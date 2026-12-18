import Pusher from "pusher";
import { NextRequest, NextResponse } from "next/server";
import { connectToMongoDB } from "@/lib/mongodb";
import Message from "@/models/Message";
import Poll from "@/models/Poll";
import { resolveDbUser } from "@/lib/pollAuth";

const NEXT_PUBLIC_PUSHER_KEY = "a11ad6345f89215d641d";
const NEXT_PUBLIC_PUSHER_CLUSTER = "ap2";
const PUSHER_APP_ID = "1864332";
const PUSHER_APP_SECRET = "c5b5701a3c858ca466e1";

const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID || PUSHER_APP_ID,
  key: process.env.PUSHER_KEY || NEXT_PUBLIC_PUSHER_KEY,
  secret: process.env.PUSHER_SECRET || PUSHER_APP_SECRET,
  cluster: process.env.PUSHER_CLUSTER || NEXT_PUBLIC_PUSHER_CLUSTER,
  useTLS: true,
});

async function readEmail(req: NextRequest) {
  const fromQuery = req.nextUrl.searchParams.get("email");
  if (fromQuery) {
    return fromQuery;
  }
  try {
    const body = await req.json();
    return body?.email as string | undefined;
  } catch {
    return undefined;
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { messageId: string } }
) {
  try {
    await connectToMongoDB();
    const email = await readEmail(req);
    const dbUser = await resolveDbUser(email);
    if (!dbUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { messageId } = params;
    const message = await Message.findById(messageId);
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (message.isDeleted) {
      return NextResponse.json({ messageId, isDeleted: true }, { status: 200 });
    }

    const poll = await Poll.findById(message.poll);
    if (!poll) {
      return NextResponse.json({ error: "Poll not found" }, { status: 404 });
    }

    const userId = dbUser._id.toString();
    const isAuthor = message.user.toString() === userId;
    const isCreator =
      poll.createdBy != null && poll.createdBy.toString() === userId;

    if (!isAuthor && !isCreator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await Message.findByIdAndUpdate(
      messageId,
      {
        $set: { isDeleted: true, reactions: [] },
      },
      { runValidators: false }
    );

    const pollId = message.poll.toString();

    try {
      await pusher.trigger("poll-channel", "message-deleted", {
        pollId,
        messageId,
        isDeleted: true,
      });
    } catch {
      // Message is saved; realtime is best-effort
    }

    return NextResponse.json({ messageId, isDeleted: true }, { status: 200 });
  } catch (error) {
    console.error("Delete message error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
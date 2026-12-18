import Pusher from "pusher";
import { NextRequest, NextResponse } from "next/server";
import { connectToMongoDB } from "@/lib/mongodb";
import Message from "@/models/Message";
import Poll from "@/models/Poll";
import { getAuthenticatedDbUser } from "@/lib/pollAuth";
import { Types } from "mongoose";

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

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { messageId: string } }
) {
  try {
    await connectToMongoDB();
    const dbUser = await getAuthenticatedDbUser();
    if (!dbUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { messageId } = params;
    const message = await Message.findById(messageId);
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (message.isDeleted) {
      return NextResponse.json({ error: "Message already deleted" }, { status: 400 });
    }

    const poll = await Poll.findById(message.poll);
    if (!poll) {
      return NextResponse.json({ error: "Poll not found" }, { status: 404 });
    }

    const isAuthor = message.user.equals(dbUser._id as Types.ObjectId);
    const isCreator =
      poll.createdBy != null &&
      poll.createdBy.equals(dbUser._id as Types.ObjectId);

    if (!isAuthor && !isCreator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    message.isDeleted = true;
    message.text = "";
    message.reactions = [];
    message.markModified("reactions");
    await message.save();

    const pollId = message.poll.toString();

    await pusher.trigger("poll-channel", "message-deleted", {
      pollId,
      messageId,
      isDeleted: true,
    });

    return NextResponse.json({ messageId, isDeleted: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
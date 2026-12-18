import Pusher from 'pusher';
import Message from "@/models/Message";
import User from "@/models/User";
import { NextRequest, NextResponse } from "next/server";
import { connectToMongoDB } from "@/lib/mongodb";

const NEXT_PUBLIC_PUSHER_KEY = "a11ad6345f89215d641d"
const NEXT_PUBLIC_PUSHER_CLUSTER = "ap2"
const PUSHER_APP_ID = "1864332"
const PUSHER_APP_SECRET = "c5b5701a3c858ca466e1"

const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID || PUSHER_APP_ID,
  key: process.env.PUSHER_KEY || NEXT_PUBLIC_PUSHER_KEY,
  secret: process.env.PUSHER_SECRET || PUSHER_APP_SECRET,
  cluster: process.env.PUSHER_CLUSTER || NEXT_PUBLIC_PUSHER_CLUSTER,
  useTLS: true
});

async function formatMessageForClient(messageId: string) {
  const doc = await Message.findById(messageId)
    .populate({
      path: "user",
      select: "username email profile",
    })
    .populate({
      path: "parentMessage",
      select: "_id text user isDeleted",
      populate: { path: "user", select: "username email" },
    })
    .populate({
      path: "reactions.users",
      select: "username email profile",
    });

  if (!doc) {
    return null;
  }

  const plain = doc.toObject();
  return {
    _id: doc._id.toString(),
    poll: doc.poll.toString(),
    text: plain.text,
    time: plain.time,
    user: plain.user,
    parentMessage: plain.parentMessage,
    reactions: plain.reactions ?? [],
    isDeleted: Boolean(plain.isDeleted),
  };
}

export async function POST(req: NextRequest) {
  try {
    await connectToMongoDB();
    const body = await req.json();
    const { message, email, pollId, parentMessageId } = body;

    if (!message || !email || !pollId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const user = await User.findOne({ email: email });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const savedMessage = await Message.create({
      poll: pollId,
      text: message,
      user: user._id,
      ...(parentMessageId ? { parentMessage: parentMessageId } : {}),
    });

    const payload = await formatMessageForClient(savedMessage._id.toString());

    await pusher.trigger('poll-channel', 'new-message', payload);

    return NextResponse.json({ message: "Message saved successfully", savedMessage: payload }, { status: 200 });

  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
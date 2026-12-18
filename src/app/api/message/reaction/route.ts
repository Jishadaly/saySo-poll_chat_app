import Pusher from "pusher";
import { NextRequest, NextResponse } from "next/server";
import { connectToMongoDB } from "@/lib/mongodb";
import Message, { IMessageReaction } from "@/models/Message";
import User from "@/models/User";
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

export async function POST(req: NextRequest) {
  try {
    await connectToMongoDB();
    const { messageId, emoji, email, pollId } = await req.json();

    if (!messageId || !emoji || !email || !pollId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (!message.reactions) {
      message.reactions = [];
    }

    const userId = user._id as Types.ObjectId;

    let currentEmoji: string | undefined;
    for (const r of message.reactions) {
      if (r.users.some((id: Types.ObjectId) => id.equals(userId))) {
        currentEmoji = r.emoji;
        break;
      }
    }

    for (let i = message.reactions.length - 1; i >= 0; i--) {
      const r = message.reactions[i];
      r.users = r.users.filter((id: Types.ObjectId) => !id.equals(userId));
      if (r.users.length === 0) {
        message.reactions.splice(i, 1);
      }
    }

    // One reaction per user: tap same emoji to remove; tap another to replace.
    if (currentEmoji !== emoji) {
      const targetIndex = message.reactions.findIndex(
        (r: IMessageReaction) => r.emoji === emoji
      );
      if (targetIndex === -1) {
        message.reactions.push({ emoji, users: [userId] });
      } else {
        message.reactions[targetIndex].users.push(userId);
      }
    }

    message.markModified("reactions");

    await message.save();

    const populated = await Message.findById(messageId).populate({
      path: "reactions.users",
      select: "username email profile",
    });

    const reactions = populated?.reactions ?? [];

    await pusher.trigger("poll-channel", "message-reaction", {
      pollId,
      messageId,
      reactions,
    });

    return NextResponse.json({ reactions }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
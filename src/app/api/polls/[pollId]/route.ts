import Poll from '@/models/Poll';
import Option from '@/models/Options';
import Message from '@/models/Message';
import { NextRequest, NextResponse } from 'next/server';
import { connectToMongoDB } from '@/lib/mongodb';
import { assertPollCreator } from '@/lib/pollAuth';
import Pusher from 'pusher';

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

export async function GET(req: NextRequest, { params }: { params: { pollId: string } }) {
    try {
        await connectToMongoDB();
        const { pollId } = params;

        const pollData = await Poll.findById(pollId)
            .populate('options')
            .populate('createdBy', 'username email profile');
        
        return NextResponse.json(pollData,  { status: 200 });
    } catch (error) {
        return NextResponse.json(error, { status: 400 });

    }
}

export async function DELETE(req: NextRequest, { params }: { params: { pollId: string } }) {
    try {
        await connectToMongoDB();
        const { pollId } = params;
        const scope = req.nextUrl.searchParams.get('scope');
        const email = req.nextUrl.searchParams.get('email');
        const auth = await assertPollCreator(pollId, email);

        if ('error' in auth) {
            return NextResponse.json({ error: auth.error }, { status: auth.status });
        }

        if (scope === 'messages') {
            await Message.deleteMany({ poll: pollId });
            try {
              await pusher.trigger('poll-channel', 'chat-cleared', { pollId });
            } catch {
              // best-effort
            }
            return NextResponse.json({ message: "Chat cleared" }, { status: 200 });
        }

        await Message.deleteMany({ poll: pollId });
        await Option.deleteMany({ poll: pollId });
        await Poll.findByIdAndDelete(pollId);

        return NextResponse.json({ message: "Poll deleted" }, { status: 200 });
    } catch (error) {
        console.error('Delete poll error:', error);
        return NextResponse.json({ error: "Failed to delete poll" }, { status: 500 });
    }
}
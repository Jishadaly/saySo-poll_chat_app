import Poll from '@/models/Poll';
import Option from '@/models/Options';
import Message from '@/models/Message';
import { NextRequest, NextResponse } from 'next/server';
import { connectToMongoDB } from '@/lib/mongodb';
import { assertPollCreator } from '@/lib/pollAuth';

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
        const auth = await assertPollCreator(pollId);

        if ('error' in auth) {
            return NextResponse.json({ error: auth.error }, { status: auth.status });
        }

        if (scope === 'messages') {
            await Message.deleteMany({ poll: pollId });
            return NextResponse.json({ message: "Chat cleared" }, { status: 200 });
        }

        await Message.deleteMany({ poll: pollId });
        await Option.deleteMany({ poll: pollId });
        await Poll.findByIdAndDelete(pollId);

        return NextResponse.json({ message: "Poll deleted" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete poll" }, { status: 500 });
    }
}
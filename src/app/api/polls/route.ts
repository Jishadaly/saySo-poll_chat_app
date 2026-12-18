import Poll from "@/models/Poll";
import { NextRequest, NextResponse } from "next/server";
import Option from "@/models/Options";
import { Types } from "mongoose";
import { connectToMongoDB } from "@/lib/mongodb";
import { getAuthenticatedDbUser } from "@/lib/pollAuth";

export async function POST(req: NextRequest) {
    await connectToMongoDB();
    const creator = await getAuthenticatedDbUser();
    if (!creator) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { question, options }: { question: string, options: string[] } = body;                                        
    try {
        const newPoll = await Poll.create({
            question,
            options: [],
            createdBy: creator._id,
        });

        const createdOptions: Types.ObjectId[] = await Promise.all(
            options.map(async (text: string): Promise<Types.ObjectId> => {
                const option = await Option.create({
                    text,
                    poll: newPoll._id
                })

                return option._id as Types.ObjectId;
            })
        )

        newPoll.options = createdOptions;
        const savedPoll = await newPoll.save();
        const populated = await Poll.findById(savedPoll._id)
            .populate("options")
            .populate("createdBy", "username email profile");
        return NextResponse.json(populated ?? savedPoll, { status: 201 })
    } catch (error) {

        return NextResponse.json({ message: 'Server error', error }, { status: 500 })

    }
}

export async function GET() {
    try {
        await connectToMongoDB();
        const polls = await Poll.find({}).sort({totalVotes:-1})
        return NextResponse.json(polls, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch polls" }, { status: 500 });
    }
}

import Message from "@/models/Message";
import { NextResponse } from "next/server";
import { connectToMongoDB } from "@/lib/mongodb";

export async function GET(req: Request,{ params }: { params: { id: string } } ) {
    const { id } = params;

    try {
        await connectToMongoDB();
        const pollData = await Message.find({ poll: id })
            .sort({ time: 1 })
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
       
        return NextResponse.json(pollData, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Failed to fetch poll data" }, { status: 400 });
    }
}
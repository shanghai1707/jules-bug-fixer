import { NextResponse } from "next/server";
import { queueManager } from "@/lib/queue";

export async function GET() {
    const queue = queueManager.getQueue();
    return NextResponse.json(queue);
}

export async function POST(req: Request) {
    const { description, images } = await req.json();
    const task = queueManager.add(description, images);
    return NextResponse.json(task);
}

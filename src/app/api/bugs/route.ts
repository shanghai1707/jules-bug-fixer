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
export async function DELETE(req: Request) {
    const { id } = await req.json();
    queueManager.deleteTask(id);
    return NextResponse.json({ success: true });
}

export async function PATCH(req: Request) {
    const { id, action } = await req.json();
    if (action === "cancel") {
        queueManager.cancelTask(id);
    }
    return NextResponse.json({ success: true });
}

import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { runDailyReminders } from "@/lib/reminders/run-daily";

export async function POST(req: Request){
    const user = await requireApiUser();
    if(!user) return NextResponse.json({ error:"Unauthorized"}, {status:401});

    const scheduledFor = new Date();
    scheduledFor.setSeconds(0, 0 );

    const result = await runDailyReminders(scheduledFor, user.id);
    return NextResponse.json(result);
}
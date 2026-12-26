import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { commitUploadBatch } from "@/lib/uploads/commit-batch";
import { NextResponse } from "next/server";

export async function POST(
    _req:Request,
    { params }: { params: Promise<{ id: string}>}
){
    const user = await requireApiUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;

    const unmatched = await prisma.uploadRow.count({
        where:{ uploadBatchId: id, isValid: true, isMatched: false },
    });
    if(unmatched > 0 ){
        return NextResponse.json(
            { error:"Resolve unmatched customers first"},
            {status:400}
        );
    }

    const result = await commitUploadBatch(id, user.id);
    return NextResponse.json(result);

}
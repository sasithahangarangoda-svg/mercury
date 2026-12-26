import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
    decisions:z.array(
        z.object({
            settlementReviewId:z.string().uuid(),
            descision: z.enum(["SETTLED", "KEEP_OPEN"]),
        })
    ),
});

export async function POST(
    req:Request,
    {params}: {params: Promise<{ id:string}>}
){
    const user = await requireApiUser();
    if(!user) return NextResponse.json({ error: "Unauthorized"}, {status:401});
    const { id: batchId} = await params;
    const body = schema.safeParse(await req.json());
    if(!body.success){
        return NextResponse.json({ error: body.error.flatten()}, {status:400});
    }
    for (const d of body.data.decisions){
        const review = await prisma.settlementReview.findFirst({
            where:{ id: d.settlementReviewId, uploadBatchId: batchId},
        });

        if(!review) continue;

        await prisma.settlementReview.update({
            where:{ id: review.id},
            data:{
                decision:d.descision,
                reviewedAt: new Date(),
                reviewedByUserId: user.id,
            },
        });

        if( d.descision === "SETTLED"){
            await prisma.invoice.update({
                where:{ id: review.invoiceId},
                data:{
                    status: "SETTLED",
                    settledAt: new Date(),
                    settledSource: "UPLOAD_CONFIRMED",
                    settledByUserId: user.id,
                },
            });
            await prisma.invoiceSettlementAudit.create({
                data:{
                    invoiceId:review.invoiceId,
                    userId:user.id,
                    source:"UPLOAD_CONFIRMED",
                    reason:"Confirmed settled after upload",
                },
            });
        }
    }

    await prisma.uploadBatch.update({
        where:{ id: batchId },
        data: {status: "COMPLETED", completedAt: new Date()}, 
    });

    return NextResponse.json({ ok: true});
}
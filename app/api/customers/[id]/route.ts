import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { updateCustomerSchema } from "@/lib/validations/customer";

export async function GET(
    _req:Request,
    { params }: {params: Promise<{ id:string}>}
){
    const user = await requireApiUser();
    if(!user) return NextResponse.json({ error: "Unauthorized"}, {status:401});
    const { id } = await params;

    const customer = await prisma.customer.findUnique({
        where:{ id },
        include: {
            contacts:true,
            invoices: { orderBy: { invoiceDate: "desc"}},
            reminderLogs: {
              orderBy: { createdAt: "desc"},
              take:50,
              include: {
                customerContact: {
                  select: { phoneNumber: true, label: true },
                },
              },
            },
        },
    });
    if(!customer) return NextResponse.json({ error: "Not Found"}, {status:404});
    return NextResponse.json({ customer});
}

export async function PATCH(
    req:Request,
    { params }: { params: Promise<{id: string }>},
){
    const user = await requireApiUser();
    if(!user) return NextResponse.json({ error: "Unauthorized"}, { status: 401});
    const { id } = await params;
    const parsed = updateCustomerSchema.safeParse(await req.json());
    if(!parsed.success){
        return NextResponse.json({ error: parsed.error.flatten()}, {status:400})
    }
    const customer = await prisma.customer.update({
        where:{ id },
        data:{
            ...parsed.data,
            email: parsed.data.email === "" ? null : parsed.data.email,
        },
    });
    return NextResponse.json({ customer});
}
import { prisma } from "@/lib/prisma";
import { toWhatsAppPhoneNumber } from "@/lib/phone";
import { buildTemplateParams } from "@/lib/whatsapp/build-reminder";
import { sendWhatsAppTemplate } from "@/lib/whatsapp/client";

export async function runDailyReminders(
  scheduledFor: Date,
  createdByUserId?: string
) {
  const existing = await prisma.reminderRun.findUnique({
    where: { scheduledFor },
  });
  if (existing?.status === "COMPLETED") {
    return { skipped: true as const, reason: "Already completed" };
  }

  const run =
    existing ??
    (await prisma.reminderRun.create({
      data: { scheduledFor, createdByUserId, status: "RUNNING" },
    }));

  const settings = await prisma.settings.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      paymentInstructions: "Contact accounts for payment details.",
    },
    update: {},
  });

  if (!settings.paymentInstructions) {
    throw new Error("Set payment instructions in Settings before sending");
  }

  const customers = await prisma.customer.findMany({
    where: {
      isActive: true,
      invoices: { some: { status: "OPEN", includeInReminder: true } },
      contacts: { some: { isActive: true, optedIn: true } },
    },
    include: {
      invoices: {
        where: { status: "OPEN", includeInReminder: true },
        orderBy: { invoiceDate: "asc" },
      },
      contacts: { where: { isActive: true, optedIn: true } },
    },
  });

  let sent = 0;
  let failed = 0;

  for (const customer of customers) {
    if (customer.invoices.length === 0 || customer.contacts.length === 0) continue;

    const { body, total } = buildTemplateParams({
      customerName: customer.name,
      invoices: customer.invoices.map((i) => ({
        invoiceNumber: i.invoiceNumber,
        amount: i.amount.toString(),
        invoiceDate: i.invoiceDate,
      })),
      paymentInstructions: settings.paymentInstructions,
    });

    for (const contact of customer.contacts) {
      try {
        const to = toWhatsAppPhoneNumber(contact.phoneNumber);
        const msgId = await sendWhatsAppTemplate({
          toE164Digits: to,
          templateName:
            process.env.WHATSAPP_REMINDER_TEMPLATE_NAME ??
            settings.whatsappTemplateName,
          languageCode: process.env.WHATSAPP_REMINDER_TEMPLATE_LANG ?? "en",
          bodyParams: [...body],
        });

        await prisma.reminderLog.create({
          data: {
            customerId: customer.id,
            customerContactId: contact.id,
            reminderRunId: run.id,
            totalAmount: total,
            messageBody: body.join(" | "),
            whatsappMsgId: msgId,
            status: "SENT",
            sentAt: new Date(),
            invoices: {
              create: customer.invoices.map((inv) => ({
                invoiceId: inv.id,
                amountAtSend: inv.amount,
              })),
            },
          },
        });
        sent++;
      } catch (e) {
        failed++;
        await prisma.reminderLog.create({
          data: {
            customerId: customer.id,
            customerContactId: contact.id,
            reminderRunId: run.id,
            totalAmount: total,
            messageBody: body.join(" | "),
            status: "FAILED",
            failureReason: e instanceof Error ? e.message : "send failed",
            invoices: {
              create: customer.invoices.map((inv) => ({
                invoiceId: inv.id,
                amountAtSend: inv.amount,
              })),
            },
          },
        });
      }
    }
  }

  await prisma.reminderRun.update({
    where: { id: run.id },
    data: {
      status: "COMPLETED",
      finishedAt: new Date(),
      customersProcessed: customers.length,
      messagesSent: sent,
      messagesFailed: failed,
    },
  });

  return { skipped: false as const, sent, failed, customers: customers.length };
}
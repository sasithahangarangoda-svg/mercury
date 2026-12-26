import { prisma } from "@/lib/prisma";
import { toWhatsAppPhoneNumber } from "@/lib/phone";
import { buildTemplateParams } from "@/lib/whatsapp/build-reminder";
import { sendWhatsAppTemplate } from "@/lib/whatsapp/client";

export type SendCustomerReminderResult = {
  sent: number;
  failed: number;
  invoiceCount: number;
  contactCount: number;
};

export async function sendCustomerReminder(
  customerId: string
): Promise<SendCustomerReminderResult> {
  const settings = await prisma.settings.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      paymentInstructions: "Contact accounts for payment details.",
    },
    update: {},
  });

  if (!settings.paymentInstructions?.trim()) {
    throw new Error("Set payment instructions in Settings before sending");
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      invoices: {
        where: { status: "OPEN", includeInReminder: true },
        orderBy: { invoiceDate: "asc" },
      },
      contacts: { where: { isActive: true, optedIn: true } },
    },
  });

  if (!customer) {
    throw new Error("Customer not found");
  }
  if (!customer.isActive) {
    throw new Error("Customer is inactive");
  }
  if (customer.invoices.length === 0) {
    throw new Error("No open invoices marked include-in-reminder");
  }
  if (customer.contacts.length === 0) {
    throw new Error("No opted-in WhatsApp contacts");
  }

  const { body, total } = buildTemplateParams({
    customerName: customer.name,
    invoices: customer.invoices.map((i) => ({
      invoiceNumber: i.invoiceNumber,
      amount: i.amount.toString(),
      invoiceDate: i.invoiceDate,
    })),
    paymentInstructions: settings.paymentInstructions,
  });

  let sent = 0;
  let failed = 0;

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
          isManual: true,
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
          isManual: true,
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

  return {
    sent,
    failed,
    invoiceCount: customer.invoices.length,
    contactCount: customer.contacts.length,
  };
}

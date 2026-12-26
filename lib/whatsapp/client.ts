import {
  bodyParamNamesFromEnv,
  buildWhatsAppBodyParameters,
  resolveWhatsAppTemplateBodySpec,
} from "@/lib/whatsapp/templateParams";

type SendTemplateInput = {
  toE164Digits: string; // 9477...
  templateName: string;
  languageCode: string;
  bodyParams: string[];
  /** Env key for named body params, e.g. WHATSAPP_REMINDER_BODY_PARAM_NAMES */
  bodyParamNamesEnvKey?: string;
};

function metaErrorMessage(data: unknown, fallback: string): string {
  const err = (data as { error?: { message?: string; error_subcode?: number; code?: number } })
    ?.error;
  if (!err?.message) return fallback;
  const parts = [err.message];
  if (err.code != null) parts.push(`(${err.code})`);
  if (err.code === 132018 || err.code === 132000 || err.code === 132012) {
    parts.push(
      "— Template variable count or format mismatch. Use exactly 4 body variables {{1}}–{{4}} " +
        "(client, invoices, total, bank) with no newlines, or set WHATSAPP_REMINDER_BODY_PARAM_NAMES."
    );
  }
  return parts.join(" ");
}

export async function sendWhatsAppTemplate(input: SendTemplateInput) {
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const version = process.env.WHATSAPP_API_VERSION ?? "v21.0";

  if (!phoneId) throw new Error("WHATSAPP_PHONE_NUMBER_ID is missing");
  if (!token) throw new Error("WHATSAPP_ACCESS_TOKEN is missing");

  const envNames = input.bodyParamNamesEnvKey
    ? bodyParamNamesFromEnv(input.bodyParamNamesEnvKey)
    : bodyParamNamesFromEnv("WHATSAPP_REMINDER_BODY_PARAM_NAMES");

  const spec = await resolveWhatsAppTemplateBodySpec(
    input.templateName,
    input.languageCode,
    token
  );

  const bodyParameters = buildWhatsAppBodyParameters(
    input.bodyParams,
    spec,
    envNames,
    input.templateName
  );

  const effectiveLanguage = spec?.languageCode || input.languageCode;

  const templatePayload: Record<string, unknown> = {
    name: input.templateName,
    language: { code: effectiveLanguage },
  };

  if (bodyParameters.length > 0) {
    templatePayload.components = [
      {
        type: "body",
        parameters: bodyParameters,
      },
    ];
  }

  const res = await fetch(
    `https://graph.facebook.com/${version}/${phoneId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: input.toE164Digits,
        type: "template",
        template: templatePayload,
      }),
    }
  );

  const json = await res.json();
  if (!res.ok) {
    throw new Error(
      metaErrorMessage(
        json,
        `Failed to send WhatsApp template: ${JSON.stringify(json?.error ?? json)}`
      )
    );
  }
  return json?.messages?.[0]?.id as string | undefined;
}

const API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";
const GRAPH = `https://graph.facebook.com/${API_VERSION}`;

export type WhatsAppBodyParamSpec = {
  mode: "positional" | "named";
  names: string[];
  languageCode: string;
};

const specCache = new Map<string, WhatsAppBodyParamSpec>();

/** WhatsApp body variables must be single-line — newlines often trigger 132018. */
export function sanitizeWhatsAppTemplateParam(value: string, maxLen = 1024): string {
  const text = String(value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!text) return "-";
  return text.slice(0, maxLen);
}

function parseBodyComponent(body: {
  text?: string;
  example?: {
    body_text?: string[][];
    body_text_named_params?: Array<{ param_name?: string }>;
  };
}): WhatsAppBodyParamSpec | null {
  const text = body.text ?? "";
  if (body.example?.body_text_named_params?.length) {
    const names = body.example.body_text_named_params
      .map((p) => p.param_name?.trim())
      .filter((n): n is string => !!n);
    if (names.length) return { mode: "named", names, languageCode: "en" };
  }

  const positional = [...text.matchAll(/\{\{(\d+)\}\}/g)].map((m) => parseInt(m[1], 10));
  if (positional.length > 0) {
    const count = Math.max(...positional);
    return {
      mode: "positional",
      names: Array.from({ length: count }, (_, i) => String(i + 1)),
      languageCode: "en",
    };
  }

  const named = [...text.matchAll(/\{\{([a-z_][a-z0-9_]*)\}\}/gi)].map((m) => m[1]);
  if (named.length > 0) {
    return { mode: "named", names: [...new Set(named)], languageCode: "en" };
  }

  return { mode: "positional", names: [], languageCode: "en" };
}

/** Load approved template body variable layout from Meta (cached). */
export async function resolveWhatsAppTemplateBodySpec(
  templateName: string,
  languageCode: string,
  token: string
): Promise<WhatsAppBodyParamSpec | null> {
  const cacheKey = `${templateName}:${languageCode}`;
  const cached = specCache.get(cacheKey);
  if (cached) return cached;

  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  if (!wabaId) return null;

  const languages = [languageCode, "en", "en_US", "en_GB"];
  for (const lang of languages) {
    const url =
      `${GRAPH}/${wabaId}/message_templates` +
      `?name=${encodeURIComponent(templateName)}` +
      `&language=${encodeURIComponent(lang)}` +
      "&fields=language,components";

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) continue;

    const data = (await res.json()) as {
      data?: Array<{
        language?: string;
        components?: Array<{ type?: string; text?: string; example?: unknown }>;
      }>;
    };
    const tmpl = data.data?.[0];
    const body = tmpl?.components?.find((c) => c.type === "BODY");
    if (!body?.text) continue;

    const spec = parseBodyComponent(body as Parameters<typeof parseBodyComponent>[0]);
    if (!spec) continue;
    spec.languageCode = tmpl?.language || lang;
    specCache.set(cacheKey, spec);
    specCache.set(`${templateName}:${spec.languageCode}`, spec);
    return spec;
  }

  return null;
}

export function bodyParamNamesFromEnv(envKey: string): string[] | null {
  const raw = process.env[envKey]?.trim();
  if (!raw) return null;
  const names = raw.split(",").map((s) => s.trim()).filter(Boolean);
  return names.length ? names : null;
}

export function buildWhatsAppBodyParameters(
  bodyParams: string[],
  spec: WhatsAppBodyParamSpec | null,
  envNames: string[] | null,
  templateName: string
): Array<{ type: "text"; text: string; parameter_name?: string }> {
  const sanitized = bodyParams.map((p) => sanitizeWhatsAppTemplateParam(p));

  let mode: "positional" | "named" = "positional";
  let names: string[] = [];

  if (spec && spec.names.length > 0) {
    mode = spec.mode;
    names = spec.names;
  } else if (envNames?.length) {
    mode = "named";
    names = envNames;
  } else {
    names = sanitized.map((_, i) => String(i + 1));
  }

  if (names.length > 0 && sanitized.length !== names.length) {
    throw new Error(
      `WhatsApp template "${templateName}" expects ${names.length} body variable(s) ` +
        `(${names.join(", ")}) but ${sanitized.length} value(s) were sent. ` +
        "Match your Meta template to 4 variables {{1}}–{{4}} (client, invoices, total, bank) " +
        "or set WHATSAPP_REMINDER_BODY_PARAM_NAMES to your template variable names."
    );
  }

  if (names.length === 0) return [];

  if (mode === "named") {
    return names.map((name, i) => ({
      type: "text" as const,
      parameter_name: name,
      text: sanitized[i] ?? "-",
    }));
  }

  return sanitized.map((text) => ({ type: "text" as const, text }));
}

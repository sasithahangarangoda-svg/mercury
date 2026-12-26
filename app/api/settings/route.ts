import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_THEME,
  parseThemePreferences,
  type ThemePreferences,
} from "@/lib/theme/preferences";
import { settingsSchema } from "@/lib/validations/settings";

function themeFromSettings(
  uiPreferences: Prisma.JsonValue | null | undefined
): ThemePreferences {
  if (uiPreferences == null) return { ...DEFAULT_THEME };
  return parseThemePreferences(uiPreferences);
}

export async function GET() {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await prisma.settings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton" },
    update: {},
  });
  const schedules = await prisma.reminderSchedule.findMany({
    orderBy: { timeOfDay: "asc" },
  });

  return NextResponse.json({
    settings,
    theme: themeFromSettings(settings.uiPreferences),
    schedules,
  });
}

export async function PATCH(req: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = settingsSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { theme, ...rest } = parsed.data;
  const data: Prisma.SettingsUpdateInput = { ...rest };

  if (theme) {
    data.uiPreferences = parseThemePreferences(theme);
  }

  if (Object.keys(data).length === 0) {
    const settings = await prisma.settings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton" },
      update: {},
    });
    return NextResponse.json({
      settings,
      theme: themeFromSettings(settings.uiPreferences),
    });
  }

  const settings = await prisma.settings.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      ...(data as Prisma.SettingsCreateInput),
    },
    update: data,
  });

  return NextResponse.json({
    settings,
    theme: themeFromSettings(settings.uiPreferences),
  });
}

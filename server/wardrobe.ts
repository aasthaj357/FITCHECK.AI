import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import {
  savedLooks,
  users,
  WardrobeItem,
  wardrobeItems,
} from "../drizzle/schema";
import { getDb } from "./db";
import { storageGetSignedUrl, storagePut } from "./storage";

export type OutfitPreferences = {
  style?: string;
  weather?: string;
  location?: string;
  culturalContext?: string;
  dressCode?: string;
  preferredColors?: string[];
  modesty?: string;
  funeralCustoms?: string;
  confirmedNoCustoms?: boolean;
  notes?: string;
};

function safeString(value: unknown, limit = 500) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function redactAndBound(value: unknown, secret: string, depth = 0): unknown {
  if (typeof value === "string")
    return (secret ? value.split(secret).join("[redacted]") : value).slice(0, 4000);
  if (value === null || typeof value === "number" || typeof value === "boolean")
    return value;
  if (depth >= 4) return "[truncated]";
  if (Array.isArray(value))
    return value.slice(0, 50).map(child => redactAndBound(child, secret, depth + 1));
  if (typeof value === "object")
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .slice(0, 32)
        .map(([key, child]) => [key.slice(0, 80), redactAndBound(child, secret, depth + 1)])
    );
  return String(value).slice(0, 4000);
}

const PRIVATE_LOG_FIELDS = new Set([
  "wardrobeitems", "itemids", "items", "itemid", "imageurl", "imagekey",
  "name", "description", "notes", "color", "colour", "stylepreferences",
  "preferredcolors", "location", "dresscode", "culturalcontext", "modesty",
  "funeralcustoms",
]);

function collectStringValues(value: unknown, depth = 0): string[] {
  if (typeof value === "string") return [value];
  if (value === null || value === undefined || depth >= 4) return [];
  if (Array.isArray(value))
    return value.flatMap(child => collectStringValues(child, depth + 1));
  if (typeof value === "object")
    return Object.values(value as Record<string, unknown>).flatMap(child =>
      collectStringValues(child, depth + 1)
    );
  return [];
}

function redactForLog(
  value: unknown,
  privateValues: readonly string[],
  depth = 0
): unknown {
  if (typeof value === "string")
    return privateValues
      .reduce((safe, privateValue) => safe.split(privateValue).join("[redacted]"), value)
      .slice(0, 4000);
  if (value === null || typeof value === "number" || typeof value === "boolean")
    return value;
  if (depth >= 4) return "[truncated]";
  if (Array.isArray(value))
    return value.slice(0, 50).map(child => redactForLog(child, privateValues, depth + 1));
  if (typeof value === "object")
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .slice(0, 32)
        .map(([key, child]) => [
          key.slice(0, 80),
          PRIVATE_LOG_FIELDS.has(key.toLowerCase())
            ? "[redacted]"
            : redactForLog(child, privateValues, depth + 1),
        ])
    );
  return String(value).slice(0, 4000);
}

const DEFAULT_FITCHECK_WEBHOOK_URL =
  "https://aastha212.app.n8n.cloud/webhook/fitcheck-ai-wardrobe";
const DEFAULT_PUBLIC_PREVIEW_ORIGIN =
  "https://8328-i7dpwv1054149hg5kcvo5-5b418f83.sg2.manus.computer";

export function getStylingIntegrationStatus() {
  return {
    configured: Boolean(
      (process.env.FITCHECK_N8N_WEBHOOK_URL?.trim() ||
        DEFAULT_FITCHECK_WEBHOOK_URL) &&
        process.env.FITCHECK_WEBHOOK_SECRET?.trim()
    ),
  };
}

async function requireDb() {
  const db = await getDb();
  if (!db)
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "The wardrobe database is not available yet.",
    });
  return db;
}

export async function listWardrobe(userId: number) {
  const db = await requireDb();
  return db
    .select()
    .from(wardrobeItems)
    .where(eq(wardrobeItems.userId, userId))
    .orderBy(desc(wardrobeItems.createdAt));
}

export async function createWardrobeItem(
  userId: number,
  item: Omit<
    WardrobeItem,
    "createdAt" | "updatedAt" | "usageCount" | "lastWornAt"
  >
) {
  const db = await requireDb();
  await db.insert(wardrobeItems).values({ ...item, userId });
  const [created] = await db
    .select()
    .from(wardrobeItems)
    .where(and(eq(wardrobeItems.id, item.id), eq(wardrobeItems.userId, userId)))
    .limit(1);
  return created;
}

export async function updateWardrobeItem(
  userId: number,
  id: string,
  patch: Partial<WardrobeItem>
) {
  const db = await requireDb();
  const safePatch = { ...patch } as Record<string, unknown>;
  delete safePatch.userId;
  delete safePatch.id;
  delete safePatch.createdAt;
  delete safePatch.usageCount;
  delete safePatch.lastWornAt;
  await db
    .update(wardrobeItems)
    .set({ ...safePatch, updatedAt: new Date() })
    .where(and(eq(wardrobeItems.id, id), eq(wardrobeItems.userId, userId)));
  const [updated] = await db
    .select()
    .from(wardrobeItems)
    .where(and(eq(wardrobeItems.id, id), eq(wardrobeItems.userId, userId)))
    .limit(1);
  if (!updated)
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "That wardrobe item could not be found.",
    });
  return updated;
}

export async function deleteWardrobeItem(userId: number, id: string) {
  const db = await requireDb();
  await db
    .delete(wardrobeItems)
    .where(and(eq(wardrobeItems.id, id), eq(wardrobeItems.userId, userId)));
  return { success: true };
}

const IMAGE_MAX_BYTES = 8 * 1024 * 1024;
function isAllowedImage(bytes: Buffer, mime: string) {
  if (mime === "image/jpeg")
    return (
      bytes.length > 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  if (mime === "image/png")
    return (
      bytes.length > 8 &&
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    );
  if (mime === "image/webp")
    return (
      bytes.length > 12 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP"
    );
  return false;
}

export async function uploadWardrobeImage(
  userId: number,
  fileName: string,
  mime: string,
  encoded: string
) {
  const normalized = encoded.replace(/^data:[^;]+;base64,/, "");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized))
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "That image upload is not valid base64.",
    });
  const bytes = Buffer.from(normalized, "base64");
  if (!bytes.length || bytes.length > IMAGE_MAX_BYTES)
    throw new TRPCError({
      code: "PAYLOAD_TOO_LARGE",
      message: "Choose an image smaller than 8 MB.",
    });
  if (!isAllowedImage(bytes, mime))
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Please upload a real JPEG, PNG, or WebP image.",
    });
  const extension = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
  const objectName =
    fileName
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .slice(0, 48) || "wardrobe-photo";
  const uploaded = await storagePut(
    `fitcheck/${userId}/${randomUUID()}-${objectName}.${extension}`,
    bytes,
    mime
  );
  return {
    key: uploaded.key,
    url: `/api/wardrobe-image?key=${encodeURIComponent(uploaded.key)}`,
  };
}

export async function generateOutfits(
  userId: number,
  input: { occasion: string; preferences: OutfitPreferences }
) {
  const items = await listWardrobe(userId);
  if (!items.length)
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Add a few pieces to your wardrobe before generating an outfit.",
    });
  if (items.length > 80)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "The styling service accepts at most 80 wardrobe items. Remove a few pieces or contact support.",
    });
  if (new Set(items.map(item => item.id)).size !== items.length)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Your wardrobe contains duplicate item IDs. Please refresh and try again.",
    });

  const webhookUrl =
    process.env.FITCHECK_N8N_WEBHOOK_URL?.trim() ||
    DEFAULT_FITCHECK_WEBHOOK_URL;
  const webhookSecret = process.env.FITCHECK_WEBHOOK_SECRET?.trim();
  if (!webhookSecret)
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        "Service not available. The server-side webhook credential has not been configured.",
    });
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(webhookUrl);
  } catch {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "The configured outfit service URL is invalid.",
    });
  }
  if (parsedUrl.protocol !== "https:")
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "The outfit webhook must use HTTPS.",
    });

  const publicOrigin =
    process.env.FITCHECK_PUBLIC_BASE_URL?.trim() ||
    DEFAULT_PUBLIC_PREVIEW_ORIGIN;
  let base: URL;
  try {
    base = new URL(publicOrigin);
  } catch {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "The public image origin is not configured correctly.",
    });
  }
  if (base.protocol !== "https:")
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "The public image origin must use HTTPS.",
    });

  // Private uploads use short-lived object-store URLs. Public, project-owned images
  // are made absolute using the stable Preview origin or an explicit public override.
  const toWebhookImageUrl = async (item: WardrobeItem): Promise<string | null> => {
    if (item.imageKey) {
      try {
        return await storageGetSignedUrl(item.imageKey);
      } catch {
        console.warn("[Fitcheck] Could not sign a wardrobe image; sending this item without an image URL.");
        return null;
      }
    }
    const raw = safeString(item.imageUrl, 2048);
    if (!raw) return null;
    try {
      const url = new URL(raw, base);
      if (url.protocol !== "https:" || url.username || url.password) return null;
      return url.toString();
    } catch {
      return null;
    }
  };

  const imageUrls = await Promise.all(items.map(toWebhookImageUrl));
  const isFuneral = input.occasion === "funeral";
  const funeralCustoms = safeString(input.preferences.funeralCustoms, 300);
  const contextNotes = [
    safeString(input.preferences.notes, 700),
    safeString(input.preferences.location, 120)
      ? `Location: ${safeString(input.preferences.location, 120)}`
      : "",
    safeString(input.preferences.culturalContext, 160)
      ? `Cultural/event context: ${safeString(input.preferences.culturalContext, 160)}`
      : "",
    safeString(input.preferences.dressCode, 120)
      ? `Dress code: ${safeString(input.preferences.dressCode, 120)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 1000);
  const requestId = randomUUID();
  const stylePreferences: Record<string, unknown> = {};
  const preferredColors = (input.preferences.preferredColors ?? [])
    .slice(0, 8)
    .map(color => safeString(color, 48))
    .filter(Boolean);
  if (preferredColors.length) stylePreferences.preferredColors = preferredColors;
  const modesty = safeString(input.preferences.modesty, 160);
  if (modesty) stylePreferences.modesty = modesty;
  const style = safeString(input.preferences.style, 120);
  const weather = safeString(input.preferences.weather, 120);
  if (style) stylePreferences.style = style;
  if (weather) stylePreferences.weather = weather;
  if (contextNotes) stylePreferences.notes = contextNotes;
  const location = safeString(input.preferences.location, 120);
  const dressCode = safeString(input.preferences.dressCode, 120);
  const culturalContext = safeString(input.preferences.culturalContext, 160);
  if (location) stylePreferences.location = location;
  if (dressCode) stylePreferences.dressCode = dressCode;
  if (culturalContext) stylePreferences.culturalContext = culturalContext;
  if (isFuneral) {
    const funeralCustoms = safeString(input.preferences.funeralCustoms, 300);
    if (funeralCustoms) stylePreferences.funeralCustoms = funeralCustoms;
    stylePreferences.confirmedNoCustoms =
      input.preferences.confirmedNoCustoms === true;
  }

  // The authenticated server owns this wardrobe. Ignore any client-provided item list.
  const payload = {
    requestId,
    occasion: input.occasion,
    stylePreferences,
    wardrobeItems: items.map((item, index) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      color: safeString(item.color, 80) || undefined,
      description: safeString(item.notes, 1000) || undefined,
      imageUrl: imageUrls[index],
    })),
  };

  let response: Response;
  try {
    response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Aastha: webhookSecret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    const detail =
      error instanceof Error && error.name === "TimeoutError"
        ? "The outfit service timed out. Please try again."
        : "Couldn't reach the outfit service. Please try again in a moment.";
    throw new TRPCError({ code: "BAD_GATEWAY", message: detail });
  }

  const responseText = await response.text();
  let result: any;
  try {
    result = JSON.parse(responseText);
  } catch {
    result = null;
  }
  if (!response.ok || response.status !== 200) {
    const source = result && typeof result === "object" && !Array.isArray(result)
      ? result as Record<string, unknown>
      : {};
    const upstream: Record<string, unknown> = { status: response.status, requestId };
    for (const field of ["error", "message", "details"] as const) {
      if (Object.hasOwn(source, field))
        upstream[field] = redactAndBound(source[field], webhookSecret);
    }
    if (!Object.hasOwn(upstream, "message")) {
      const rawMessage = responseText.trim() || response.statusText || "The webhook returned an empty error response.";
      upstream.message = redactAndBound(rawMessage, webhookSecret);
    }
    const privateLogValues = [
      webhookSecret,
      ...payload.wardrobeItems.flatMap(item => [
        item.id, item.name, item.color, item.description, item.imageUrl,
      ]),
      ...collectStringValues(payload.stylePreferences),
    ].filter((value): value is string => typeof value === "string" && value.length >= 4);
    const safeUpstreamLog = redactForLog(upstream, [...new Set(privateLogValues)]);
    console.error("[Fitcheck] n8n non-200 response", JSON.stringify(safeUpstreamLog));
    const displayFields = [upstream.error, upstream.message, upstream.details]
      .filter(value => value !== undefined)
      .map(value => typeof value === "string" ? value : JSON.stringify(value));
    const message = [`n8n returned HTTP ${response.status}.`, ...displayFields].join("\n");
    const code = response.status === 400
      ? "BAD_REQUEST"
      : response.status === 403
        ? "FORBIDDEN"
        : "BAD_GATEWAY";
    throw new TRPCError({
      code,
      message,
      cause: { fitcheckUpstream: upstream },
    });
  }
  if (result?.success === false && result?.error === "validation_failed") {
    const details = Array.isArray(result.details)
      ? result.details.map((value: unknown) => safeString(value, 350)).filter(Boolean)
      : [];
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: details.length
        ? `The outfit request was invalid. Please review:\n${details.map((detail: string) => `• ${detail}`).join("\n")}`
        : safeString(result.message, 500) || "The outfit request was invalid.",
    });
  }
  if (result?.success === false)
    throw new TRPCError({
      code: "BAD_GATEWAY",
      message: "Couldn't create outfits right now, please try again.",
    });

  if (
    !result ||
    result.success !== true ||
    result.requestId !== requestId ||
    !Array.isArray(result.outfits)
  )
    throw new TRPCError({
      code: "BAD_GATEWAY",
      message: "The outfit service returned an invalid response. Please try again.",
    });

  if (result.outfits.length === 0 && typeof result.followUpQuestion === "string" && result.followUpQuestion.trim()) {
    if (!isFuneral)
      throw new TRPCError({
        code: "BAD_GATEWAY",
        message: "The outfit service returned an unexpected follow-up question.",
      });
    return {
      requestId,
      upstreamStatus: response.status,
      outfits: [],
      followUpQuestion: safeString(result.followUpQuestion, 500),
    };
  }

  const byId = new Map(items.map(item => [item.id, item]));
  const submittedById = new Map(payload.wardrobeItems.map(item => [item.id, item]));
  const coreCategories = new Set([
    "tops",
    "bottoms",
    "dresses-one-pieces",
    "ethnic-wear",
    "layers",
  ]);
  const signatures = new Set<string>();
  const cleanOutfits: Array<Record<string, any>> = [];

  for (const outfit of result.outfits.slice(0, 12)) {
    if (!outfit || typeof outfit !== "object" || Array.isArray(outfit))
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service returned a malformed outfit." });
    if (!Array.isArray(outfit.itemIds) || outfit.itemIds.length < 1 || outfit.itemIds.length > 80 || outfit.itemIds.some((id: unknown) => typeof id !== "string"))
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service returned invalid wardrobe item IDs." });
    const itemIds = Array.from(new Set<string>(outfit.itemIds));
    if (itemIds.length !== outfit.itemIds.length)
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service repeated an item ID. Please try again." });
    if (itemIds.some(id => !byId.has(id)))
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service included an item outside your wardrobe. Please try again." });

    if (!Array.isArray(outfit.items) || outfit.items.length !== itemIds.length)
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service returned incomplete outfit item photos." });
    const responseItemIds = outfit.items.map((item: any) => item?.id);
    if (
      responseItemIds.some((id: unknown) => typeof id !== "string") ||
      new Set(responseItemIds).size !== responseItemIds.length ||
      [...responseItemIds].sort().join("|") !== [...itemIds].sort().join("|")
    )
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service item photos do not match its selected wardrobe IDs." });
    for (const remoteItem of outfit.items) {
      const owned = byId.get(remoteItem.id)!;
      const submitted = submittedById.get(remoteItem.id)!;
      if (
        remoteItem.name !== owned.name ||
        remoteItem.category !== owned.category ||
        !(remoteItem.imageUrl === null || typeof remoteItem.imageUrl === "string") ||
        remoteItem.imageUrl !== submitted.imageUrl
      )
        throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service returned mismatched item details or photos." });
    }

    if (outfit.alternatives !== undefined && !Array.isArray(outfit.alternatives))
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service returned malformed alternatives." });
    const alternatives = (outfit.alternatives ?? []).map((alt: any) => {
      if (!alt || typeof alt !== "object" || typeof alt.itemId !== "string" || !byId.has(alt.itemId))
        throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service included an alternative outside your wardrobe." });
      return { itemId: alt.itemId, reason: safeString(alt.reason, 260) };
    }).slice(0, 6);

    const selectedItems = itemIds.map(id => byId.get(id)!);
    const hasSeparateTop = selectedItems.some(item => item.category === "tops");
    const hasSeparateBottom = selectedItems.some(item => item.category === "bottoms");
    const hasStandaloneLook = selectedItems.some(
      item =>
        item.category === "dresses-one-pieces" ||
        (item.category === "ethnic-wear" && !/\bdupatta\b/i.test(`${item.name} ${item.notes ?? ""}`))
    );
    if (!hasStandaloneLook && !(hasSeparateTop && hasSeparateBottom))
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service returned an incomplete outfit." });
    const coreIds = selectedItems.filter(item => coreCategories.has(item.category)).map(item => item.id).sort();
    if (!coreIds.length)
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service returned accessories without an owned garment." });
    const signature = coreIds.join("|");
    if (signatures.has(signature)) continue;
    signatures.add(signature);

    const title = safeString(outfit.title, 140);
    const summary = safeString(outfit.summary, 500);
    const stylingReason = safeString(outfit.stylingReason, 700);
    if (!title || !summary || !stylingReason)
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The outfit service omitted required styling details." });
    cleanOutfits.push({
      id: safeString(outfit.id, 80) || randomUUID(),
      title,
      summary,
      stylingReason,
      occasionSuitability: safeString(outfit.occasionSuitability, 400),
      colorStory: safeString(outfit.colorStory, 240),
      itemIds,
      // Never pass a third-party image URL through to the browser; rehydrate these
      // records using only the active user's owned DB rows.
      items: selectedItems.map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        color: item.color,
        imageUrl: item.imageUrl || null,
      })),
      alternatives,
      alternativeItems: alternatives.map((alt: { itemId: string; reason: string }) => ({
        ...alt,
        item: byId.get(alt.itemId),
      })),
      missingItems: Array.isArray(outfit.missingItems)
        ? outfit.missingItems.map((item: unknown) => safeString(item, 120)).filter(Boolean).slice(0, 5)
        : [],
    });
    if (cleanOutfits.length === 3) break;
  }

  if (!cleanOutfits.length)
    throw new TRPCError({
      code: "BAD_GATEWAY",
      message: "Couldn't create outfits right now, please try again.",
    });
  console.info("[Fitcheck] n8n interview/outfit response verified", JSON.stringify({
    status: response.status,
    requestId,
    outfitCount: cleanOutfits.length,
    outfits: cleanOutfits.map(outfit => ({
      title: outfit.title,
      itemIds: outfit.itemIds,
      photoCount: outfit.items.filter((item: { imageUrl: string | null }) => Boolean(item.imageUrl)).length,
    })),
  }));
  return {
    requestId,
    upstreamStatus: response.status,
    outfits: cleanOutfits,
    followUpQuestion: null,
  };
}
export async function saveLook(
  userId: number,
  input: {
    title: string;
    occasion: string;
    explanation: string;
    itemIds: string[];
    alternatives: Array<{ itemId: string; reason: string }>;
  }
) {
  const db = await requireDb();
  const ids = [...new Set(input.itemIds)];
  if (!ids.length)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "A saved look must include wardrobe pieces.",
    });
  const owned = await db
    .select({ id: wardrobeItems.id })
    .from(wardrobeItems)
    .where(
      and(eq(wardrobeItems.userId, userId), inArray(wardrobeItems.id, ids))
    );
  if (owned.length !== ids.length)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "A saved look included an item that is not in your wardrobe.",
    });
  const id = randomUUID();
  await db.insert(savedLooks).values({
    id,
    userId,
    title: input.title.slice(0, 180),
    occasion: input.occasion.slice(0, 80),
    explanation: input.explanation.slice(0, 1200),
    itemIds: ids,
    alternatives: input.alternatives
      .filter(alt => owned.some(row => row.id === alt.itemId))
      .slice(0, 10),
  });
  await db
    .update(wardrobeItems)
    .set({
      usageCount: sql`${wardrobeItems.usageCount} + 1`,
      lastWornAt: new Date(),
    })
    .where(
      and(eq(wardrobeItems.userId, userId), inArray(wardrobeItems.id, ids))
    );
  return { id };
}

export async function listSavedLooks(userId: number) {
  const db = await requireDb();
  const looks = await db
    .select()
    .from(savedLooks)
    .where(eq(savedLooks.userId, userId))
    .orderBy(desc(savedLooks.createdAt));
  const items = await listWardrobe(userId);
  const byId = new Map(items.map(item => [item.id, item]));
  return looks.map(look => ({
    ...look,
    items: look.itemIds.map(id => byId.get(id)).filter(Boolean),
  }));
}

export async function deleteSavedLook(userId: number, id: string) {
  const db = await requireDb();
  await db
    .delete(savedLooks)
    .where(and(eq(savedLooks.id, id), eq(savedLooks.userId, userId)));
  return { success: true };
}

export async function getInsights(userId: number) {
  const items = await listWardrobe(userId);
  const mostUsed = [...items]
    .sort((a, b) => b.usageCount - a.usageCount)
    .slice(0, 5);
  const underused = [...items]
    .sort((a, b) => a.usageCount - b.usageCount)
    .slice(0, 5);
  const categories = items.reduce<Record<string, number>>((totals, item) => {
    totals[item.category] = (totals[item.category] ?? 0) + 1;
    return totals;
  }, {});
  const category = (name: string) =>
    items.filter(item => item.category === name).length;
  const footwear = Math.max(1, category("footwear"));
  const outfitPossibilities = Math.min(
    999,
    Math.max(
      0,
      category("tops") * Math.max(1, category("bottoms")) * footwear +
        (category("dresses-one-pieces") + category("ethnic-wear")) * footwear
    )
  );
  return {
    totalItems: items.length,
    categories,
    mostUsed,
    underused,
    outfitPossibilities,
  };
}

export async function updateProfile(
  userId: number,
  name: string,
  preferences: Record<string, unknown>
) {
  const db = await requireDb();
  await db
    .update(users)
    .set({ name: name.trim().slice(0, 120), preferences })
    .where(eq(users.id, userId));
  const [updated] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return updated;
}

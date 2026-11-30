import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt } from "drizzle-orm";
import type { Request, Response } from "express";
import { parse as parseCookie } from "cookie";
import { appSessions, User, users } from "../drizzle/schema";
import { getDb, getUserByEmail } from "./db";

const scrypt = promisify(scryptCallback);
export const SESSION_COOKIE = "fitcheck_session";
export const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;
export const DEMO_EMAIL = "demo@fitcheck.ai";
export const DEMO_PASSWORD = "FitcheckDemo123!";

export type PublicUser = Pick<
  User,
  "id" | "name" | "email" | "preferences" | "createdAt"
>;
export const publicUser = (user: User): PublicUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  preferences: user.preferences,
  createdAt: user.createdAt,
});

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  encoded: string | null
): Promise<boolean> {
  if (!encoded) return false;
  const [algorithm, salt, expectedHex] = encoded.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const tokenDigest = (token: string) =>
  createHash("sha256").update(token).digest("hex");

function setSessionCookie(res: Response, token: string) {
  // Preview is HTTPS in a cross-site iframe even if the upstream request is HTTP.
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: SESSION_DURATION_MS,
  });
}

export async function createSession(user: User, res: Response) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const token = randomBytes(32).toString("base64url");
  await db.insert(appSessions).values({
    userId: user.id,
    tokenHash: tokenDigest(token),
    expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
  });
  await db
    .update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, user.id));
  setSessionCookie(res, token);
  return publicUser(user);
}

export async function loginWithPassword(
  email: string,
  password: string,
  res: Response
) {
  const normalized = email.trim().toLowerCase();
  const user = await getUserByEmail(normalized);
  if (!user || !(await verifyPassword(password, user.passwordHash)))
    return null;
  return createSession(user, res);
}

export async function registerWithPassword(
  name: string,
  email: string,
  password: string,
  res: Response
) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const normalized = email.trim().toLowerCase();
  if (await getUserByEmail(normalized)) return null;
  const safeId = createHash("sha256")
    .update(normalized)
    .digest("hex")
    .slice(0, 56);
  const passwordHash = await hashPassword(password);
  await db.insert(users).values({
    openId: `pwd_${safeId}`,
    name: name.trim(),
    email: normalized,
    loginMethod: "email-password",
    passwordHash,
    role: "user",
    lastSignedIn: new Date(),
  });
  const created = await getUserByEmail(normalized);
  if (!created) throw new Error("Account creation could not be confirmed");
  return createSession(created, res);
}

export async function demoUserWithSession(res: Response) {
  const user = await getUserByEmail(DEMO_EMAIL);
  if (!user) throw new Error("The demo account has not been seeded yet");
  return createSession(user, res);
}

export async function authenticateSession(req: Request): Promise<User | null> {
  const token = parseCookie(req.headers.cookie ?? "")[SESSION_COOKIE];
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const now = new Date();
  const matches = await db
    .select({ user: users })
    .from(appSessions)
    .innerJoin(users, eq(appSessions.userId, users.id))
    .where(
      and(
        eq(appSessions.tokenHash, tokenDigest(token)),
        gt(appSessions.expiresAt, now)
      )
    )
    .limit(1);
  return matches[0]?.user ?? null;
}

export async function endSession(req: Request, res: Response) {
  const token = parseCookie(req.headers.cookie ?? "")[SESSION_COOKIE];
  if (token) {
    const db = await getDb();
    if (db)
      await db
        .delete(appSessions)
        .where(eq(appSessions.tokenHash, tokenDigest(token)));
  }
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
  });
}

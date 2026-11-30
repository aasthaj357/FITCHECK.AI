import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { authenticateSession } from "../auth";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;
  try {
    user = await authenticateSession(opts.req);
  } catch (error) {
    console.error(
      "[Auth] Session lookup failed:",
      error instanceof Error ? error.message : "unknown error"
    );
  }
  return { req: opts.req, res: opts.res, user };
}

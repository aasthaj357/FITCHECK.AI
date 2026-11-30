import type { Express } from "express";
import { and, eq } from "drizzle-orm";
import { wardrobeItems } from "../../drizzle/schema";
import { getDb } from "../db";
import { storageGetSignedUrl } from "../storage";
import { authenticateSession } from "../auth";

/**
 * User-upload images are served through an account-checked endpoint. Do not
 * mount a catch-all on /manus-storage: that namespace is platform-owned.
 */
export function registerWardrobeImageRoute(app: Express) {
  app.get("/api/wardrobe-image", async (req, res) => {
    try {
      const user = await authenticateSession(req);
      if (!user) {
        res.status(401).send("Sign in to view this wardrobe photo.");
        return;
      }
      const key = typeof req.query.key === "string" ? req.query.key : "";
      const ownerPrefix = `fitcheck/${user.id}/`;
      if (
        !key ||
        key.length > 512 ||
        !key.startsWith(ownerPrefix) ||
        key.includes("..") ||
        !/^[A-Za-z0-9._/-]+$/.test(key)
      ) {
        res.status(404).send("Wardrobe photo not found.");
        return;
      }
      const db = await getDb();
      if (!db) {
        res.status(503).send("Wardrobe storage is unavailable.");
        return;
      }
      const [owned] = await db
        .select({ id: wardrobeItems.id })
        .from(wardrobeItems)
        .where(
          and(
            eq(wardrobeItems.userId, user.id),
            eq(wardrobeItems.imageKey, key)
          )
        )
        .limit(1);
      if (!owned) {
        res.status(404).send("Wardrobe photo not found.");
        return;
      }

      const signedUrl = await storageGetSignedUrl(key);
      res.set("Cache-Control", "private, no-store");
      res.redirect(307, signedUrl);
    } catch (error) {
      console.error(
        "[WardrobeImage] request failed:",
        error instanceof Error ? error.message : "unknown error"
      );
      res.status(502).send("Could not open this wardrobe photo.");
    }
  });
}

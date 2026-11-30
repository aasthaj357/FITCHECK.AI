import {
  boolean,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export type UserPreferences = {
  preferredStyle?: string;
  preferredColors?: string[];
  modesty?: string;
  location?: string;
  culturalContext?: string;
};

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  // Manus OAuth remains compatible; email/password accounts use a stable synthetic identifier.
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  loginMethod: varchar("loginMethod", { length: 64 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  preferences: json("preferences").$type<UserPreferences>(),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const appSessions = mysqlTable("app_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const wardrobeItems = mysqlTable("wardrobe_items", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 180 }).notNull(),
  category: varchar("category", { length: 48 }).notNull(),
  color: varchar("color", { length: 80 }).notNull(),
  style: varchar("style", { length: 120 }).notNull(),
  season: varchar("season", { length: 100 }).notNull(),
  occasionTags: json("occasionTags").$type<string[]>().notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: varchar("imageKey", { length: 512 }),
  notes: text("notes"),
  usageCount: int("usageCount").default(0).notNull(),
  lastWornAt: timestamp("lastWornAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WardrobeItem = typeof wardrobeItems.$inferSelect;
export type NewWardrobeItem = typeof wardrobeItems.$inferInsert;

export const savedLooks = mysqlTable("saved_looks", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  occasion: varchar("occasion", { length: 80 }).notNull(),
  explanation: text("explanation").notNull(),
  itemIds: json("itemIds").$type<string[]>().notNull(),
  alternatives: json("alternatives")
    .$type<Array<{ itemId: string; reason: string }>>()
    .notNull(),
  isSeededDemo: boolean("isSeededDemo").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SavedLook = typeof savedLooks.$inferSelect;

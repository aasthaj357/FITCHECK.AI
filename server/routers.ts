import { TRPCError } from "@trpc/server";
import type { inferRouterOutputs } from "@trpc/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { wardrobeCategoryIds } from "../shared/wardrobe";
import { fitcheckOccasions } from "../shared/styling";
import {
  endSession,
  loginWithPassword,
  demoUserWithSession,
  publicUser,
  registerWithPassword,
} from "./auth";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  createWardrobeItem,
  deleteSavedLook,
  deleteWardrobeItem,
  generateOutfits,
  getInsights,
  listSavedLooks,
  listWardrobe,
  saveLook,
  getStylingIntegrationStatus,
  updateProfile,
  updateWardrobeItem,
  uploadWardrobeImage,
} from "./wardrobe";

const itemInput = z.object({
  name: z.string().trim().min(1).max(180),
  category: z.enum(wardrobeCategoryIds),
  color: z.string().trim().min(1).max(80),
  style: z.string().trim().min(1).max(120),
  season: z.string().trim().min(1).max(100),
  occasionTags: z.array(z.string().max(48)).max(20).default([]),
  imageUrl: z.string().min(1).max(2048),
  imageKey: z.string().max(512).nullable().optional(),
  notes: z.string().trim().min(8).max(1000),
}).superRefine((item, ctx) => {
  const hasProtectedUpload = Boolean(item.imageKey) &&
    item.imageUrl ===
      `/api/wardrobe-image?key=${encodeURIComponent(item.imageKey ?? "")}`;
  const isNeutralPlaceholder = item.imageUrl === "/images/product-placeholder.svg";
  const isManagedGeneratedAsset =
    /^\/manus-storage\/async-images\/[A-Za-z0-9_-]+\/image-[1-9][0-9]*\.webp$/.test(
      item.imageUrl
    );
  if (!hasProtectedUpload && !isNeutralPlaceholder && !isManagedGeneratedAsset) {
    ctx.addIssue({
      code: "custom",
      path: ["imageUrl"],
      message: "Use an uploaded, verified, or neutral-placeholder product image.",
    });
  }
});
const preferenceSchema = z.object({
  style: z.string().max(120).optional(),
  weather: z.string().max(120).optional(),
  location: z.string().max(120).optional(),
  culturalContext: z.string().max(160).optional(),
  dressCode: z.string().max(120).optional(),
  notes: z.string().max(1000).optional(),
  preferredColors: z.array(z.string().max(48)).max(8).optional(),
  modesty: z.string().max(160).optional(),
  funeralCustoms: z.string().max(300).optional(),
  confirmedNoCustoms: z.boolean().optional(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) =>
      ctx.user ? publicUser(ctx.user) : null
    ),
    register: publicProcedure
      .input(
        z.object({
          name: z.string().trim().min(2).max(120),
          email: z.string().trim().email().max(320),
          password: z.string().min(10).max(128),
        })
      )
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await registerWithPassword(
            input.name,
            input.email,
            input.password,
            ctx.res
          );
          if (!user)
            throw new TRPCError({
              code: "CONFLICT",
              message:
                "An account with this email already exists. Try signing in instead.",
            });
          return user;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error(
            "[Auth] Registration failed:",
            error instanceof Error ? error.message : "unknown error"
          );
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message:
              "We couldn't create your account right now. Please try again.",
          });
        }
      }),
    login: publicProcedure
      .input(
        z.object({
          email: z.string().email().max(320),
          password: z.string().min(1).max(128),
        })
      )
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await loginWithPassword(
            input.email,
            input.password,
            ctx.res
          );
          if (!user)
            throw new TRPCError({
              code: "UNAUTHORIZED",
              message: "Email or password doesn't match. Please try again.",
            });
          return user;
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error(
            "[Auth] Login failed:",
            error instanceof Error ? error.message : "unknown error"
          );
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Sign in is temporarily unavailable. Please try again.",
          });
        }
      }),
    demoLogin: publicProcedure.mutation(async ({ ctx }) => {
      try {
        return await demoUserWithSession(ctx.res);
      } catch (error) {
        console.error(
          "[Auth] Demo login failed:",
          error instanceof Error ? error.message : "unknown error"
        );
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message:
            "The demo account is not ready yet. Please try again in a moment.",
        });
      }
    }),
    logout: publicProcedure.mutation(async ({ ctx }) => {
      await endSession(ctx.req, ctx.res);
      return { success: true } as const;
    }),
  }),
  wardrobe: router({
    list: protectedProcedure.query(({ ctx }) => listWardrobe(ctx.user.id)),
    integrationStatus: protectedProcedure.query(() =>
      getStylingIntegrationStatus()
    ),
    add: protectedProcedure
      .input(itemInput)
      .mutation(({ input, ctx }) =>
        createWardrobeItem(ctx.user.id, {
          id: randomUUID(),
          ...input,
          imageKey: input.imageKey ?? null,
          notes: input.notes ?? null,
          userId: ctx.user.id,
        })
      ),
    update: protectedProcedure
      .input(z.object({ id: z.string().min(1), patch: itemInput }))
      .mutation(({ input, ctx }) =>
        updateWardrobeItem(ctx.user.id, input.id, input.patch as any)
      ),
    remove: protectedProcedure
      .input(z.object({ id: z.string().min(1) }))
      .mutation(({ input, ctx }) => deleteWardrobeItem(ctx.user.id, input.id)),
    uploadImage: protectedProcedure
      .input(
        z.object({
          fileName: z.string().max(180),
          mime: z.string().max(80),
          base64: z.string().max(12_000_000),
        })
      )
      .mutation(async ({ input, ctx }) => {
        try {
          return await uploadWardrobeImage(
            ctx.user.id,
            input.fileName,
            input.mime,
            input.base64
          );
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          console.error(
            "[Upload] Image storage failed:",
            error instanceof Error ? error.message : "unknown error"
          );
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message:
              "Image storage is unavailable. Try again later or use a smaller photo.",
          });
        }
      }),
    generate: protectedProcedure
      .input(
        z.object({
          occasion: z.enum(fitcheckOccasions),
          preferences: preferenceSchema,
        })
      )
      .mutation(({ input, ctx }) => generateOutfits(ctx.user.id, input)),
    insights: protectedProcedure.query(({ ctx }) => getInsights(ctx.user.id)),
  }),
  looks: router({
    list: protectedProcedure.query(({ ctx }) => listSavedLooks(ctx.user.id)),
    save: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1).max(180),
          occasion: z.string().min(1).max(80),
          explanation: z.string().max(1200),
          itemIds: z.array(z.string()).min(1).max(20),
          alternatives: z
            .array(
              z.object({ itemId: z.string(), reason: z.string().max(260) })
            )
            .max(10)
            .default([]),
        })
      )
      .mutation(({ input, ctx }) => saveLook(ctx.user.id, input)),
    remove: protectedProcedure
      .input(z.object({ id: z.string() }))
      .mutation(({ input, ctx }) => deleteSavedLook(ctx.user.id, input.id)),
  }),
  profile: router({
    update: protectedProcedure
      .input(
        z.object({
          name: z.string().min(2).max(120),
          preferences: z.record(z.string(), z.unknown()),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const user = await updateProfile(
          ctx.user.id,
          input.name,
          input.preferences
        );
        return publicUser(user);
      }),
  }),
});

export type AppRouter = typeof appRouter;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

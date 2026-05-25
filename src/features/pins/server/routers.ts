import { TRPCError } from "@trpc/server";
import { UTApi } from "uploadthing/server";
import { z } from "zod";
import { CATEGORIES } from "@/lib/constants";
import prisma from "@/lib/db";
import {
  baseProcedure,
  createTRPCRouter,
  protectedProcedure,
} from "@/trpc/init";

const utapi = new UTApi();

const authorSelect = {
  id: true,
  name: true,
  username: true,
  image: true,
} as const;

const pinInclude = {
  user: { select: authorSelect },
  _count: { select: { likes: true, saves: true, comments: true } },
} as const;

export const pinsRouter = createTRPCRouter({
  getMany: baseProcedure
    .input(
      z.object({
        cursor: z.string().nullish(),
        limit: z.number().min(1).max(50).default(20),
        // Restrict to known categories; tolerate junk values by ignoring them
        // (falls back to no category filter) rather than throwing.
        category: z.enum(CATEGORIES).nullish().catch(null),
        search: z.string().nullish(),
      }),
    )
    .query(async ({ input }) => {
      const { cursor, limit, category, search } = input;
      const pins = await prisma.pin.findMany({
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        where: {
          ...(category ? { category } : {}),
          ...(search
            ? {
                OR: [
                  { title: { contains: search, mode: "insensitive" } },
                  { description: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: pinInclude,
      });

      let nextCursor: string | undefined;
      if (pins.length > limit) {
        nextCursor = pins.pop()?.id;
      }
      return { items: pins, nextCursor };
    }),

  getByUser: baseProcedure
    .input(
      z.object({
        userId: z.string(),
        cursor: z.string().nullish(),
        limit: z.number().min(1).max(50).default(20),
      }),
    )
    .query(async ({ input }) => {
      const { userId, cursor, limit } = input;
      const pins = await prisma.pin.findMany({
        where: { userId },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: pinInclude,
      });

      let nextCursor: string | undefined;
      if (pins.length > limit) {
        nextCursor = pins.pop()?.id;
      }
      return { items: pins, nextCursor };
    }),

  getOne: baseProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const pin = await prisma.pin.findUnique({
        where: { id: input.id },
        include: pinInclude,
      });
      if (!pin) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Pin not found" });
      }

      let isLiked = false;
      let isSaved = false;
      if (ctx.session) {
        const userId = ctx.session.user.id;
        const [like, save] = await Promise.all([
          prisma.like.findUnique({
            where: { userId_pinId: { userId, pinId: pin.id } },
          }),
          prisma.save.findUnique({
            where: { userId_pinId: { userId, pinId: pin.id } },
          }),
        ]);
        isLiked = Boolean(like);
        isSaved = Boolean(save);
      }
      return { ...pin, isLiked, isSaved };
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1).max(140),
        description: z.string().max(2000).optional(),
        imageUrl: z.string().url(),
        imageKey: z.string().min(1),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        category: z.enum(CATEGORIES),
      }),
    )
    .mutation(({ ctx, input }) =>
      prisma.pin.create({
        data: { ...input, userId: ctx.auth.user.id },
      }),
    ),

  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const pin = await prisma.pin.findUnique({ where: { id: input.id } });
      if (!pin) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Pin not found" });
      }
      if (pin.userId !== ctx.auth.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Not your pin" });
      }
      if (pin.imageKey) {
        await utapi.deleteFiles(pin.imageKey).catch((err) => {
          console.error("Failed to delete pin image", pin.imageKey, err);
        });
      }
      return prisma.pin.delete({ where: { id: pin.id } });
    }),
});

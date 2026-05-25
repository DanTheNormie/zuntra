import { z } from "zod";
import prisma from "@/lib/db";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import {
  baseProcedure,
  createTRPCRouter,
  protectedProcedure,
} from "@/trpc/init";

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

export const savesRouter = createTRPCRouter({
  toggle: protectedProcedure
    .input(z.object({ pinId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.auth.user.id;

      // See likes.toggle: idempotent under concurrent double-clicks.
      const deleted = await prisma.save.deleteMany({
        where: { userId, pinId: input.pinId },
      });
      if (deleted.count > 0) return { saved: false };

      try {
        await prisma.save.create({ data: { userId, pinId: input.pinId } });
      } catch (err) {
        if (!isUniqueConstraintError(err)) throw err;
      }
      return { saved: true };
    }),

  // Saved pins for the currently authenticated user.
  getMine: protectedProcedure.query(async ({ ctx }) => {
    const saves = await prisma.save.findMany({
      where: { userId: ctx.auth.user.id },
      orderBy: { createdAt: "desc" },
      include: { pin: { include: pinInclude } },
    });
    return saves.map((s) => s.pin);
  }),

  // Saved pins for any user (used on public profile pages). Cursor paginated
  // on the Save id so profiles don't load the entire save history at once.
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
      const saves = await prisma.save.findMany({
        where: { userId },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: { pin: { include: pinInclude } },
      });

      let nextCursor: string | undefined;
      if (saves.length > limit) {
        nextCursor = saves.pop()?.id;
      }
      return { items: saves.map((s) => s.pin), nextCursor };
    }),
});

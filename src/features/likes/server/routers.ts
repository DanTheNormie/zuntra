import { z } from "zod";
import prisma from "@/lib/db";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const likesRouter = createTRPCRouter({
  toggle: protectedProcedure
    .input(z.object({ pinId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.auth.user.id;

      // Delete-then-create keeps the toggle idempotent: deleteMany of 0 rows
      // is a no-op, and a concurrent double-click that races on create hits
      // the unique constraint, which we swallow (net result: liked).
      const deleted = await prisma.like.deleteMany({
        where: { userId, pinId: input.pinId },
      });
      if (deleted.count > 0) return { liked: false };

      try {
        await prisma.like.create({ data: { userId, pinId: input.pinId } });
      } catch (err) {
        if (!isUniqueConstraintError(err)) throw err;
      }
      return { liked: true };
    }),
});

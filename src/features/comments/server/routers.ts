import { TRPCError } from "@trpc/server";
import { z } from "zod";
import prisma from "@/lib/db";
import {
  baseProcedure,
  createTRPCRouter,
  protectedProcedure,
} from "@/trpc/init";

export const commentsRouter = createTRPCRouter({
  getByPin: baseProcedure
    .input(z.object({ pinId: z.string() }))
    .query(({ input }) =>
      prisma.comment.findMany({
        where: { pinId: input.pinId },
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { id: true, name: true, username: true, image: true },
          },
        },
      }),
    ),

  create: protectedProcedure
    .input(
      z.object({
        pinId: z.string(),
        text: z.string().min(1).max(1000),
      }),
    )
    .mutation(({ ctx, input }) =>
      prisma.comment.create({
        data: {
          text: input.text,
          pinId: input.pinId,
          userId: ctx.auth.user.id,
        },
        include: {
          user: {
            select: { id: true, name: true, username: true, image: true },
          },
        },
      }),
    ),

  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const comment = await prisma.comment.findUnique({
        where: { id: input.id },
      });
      if (!comment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Comment not found",
        });
      }
      if (comment.userId !== ctx.auth.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Not your comment" });
      }
      return prisma.comment.delete({ where: { id: comment.id } });
    }),
});

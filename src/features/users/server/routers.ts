import { TRPCError } from "@trpc/server";
import { UTApi } from "uploadthing/server";
import { z } from "zod";
import prisma from "@/lib/db";
import { isUniqueConstraintError } from "@/lib/prisma-errors";
import {
  baseProcedure,
  createTRPCRouter,
  protectedProcedure,
} from "@/trpc/init";

const utapi = new UTApi();

const profileSelect = {
  id: true,
  name: true,
  username: true,
  image: true,
  bio: true,
  createdAt: true,
  _count: { select: { pins: true, saves: true } },
} as const;

export const usersRouter = createTRPCRouter({
  // Accepts a username or, as a fallback, a user id (for users without a
  // username set). Used by the /[username] profile page. A username is matched
  // first so it can never be shadowed by a user whose id equals the handle.
  getProfile: baseProcedure
    .input(z.object({ handle: z.string() }))
    .query(async ({ input }) => {
      const user =
        (await prisma.user.findUnique({
          where: { username: input.handle },
          select: profileSelect,
        })) ??
        (await prisma.user.findUnique({
          where: { id: input.handle },
          select: profileSelect,
        }));
      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
      }
      return user;
    }),

  me: protectedProcedure.query(({ ctx }) =>
    prisma.user.findUnique({
      where: { id: ctx.auth.user.id },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        bio: true,
      },
    }),
  ),

  updateProfile: protectedProcedure
    .input(
      z.object({
        username: z
          .string()
          .min(3)
          .max(30)
          .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers and underscores only")
          .optional(),
        bio: z.string().max(300).optional(),
        image: z.string().url().optional(),
        imageKey: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.username) {
        const taken = await prisma.user.findFirst({
          where: { username: input.username, NOT: { id: ctx.auth.user.id } },
          select: { id: true },
        });
        if (taken) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Username already taken",
          });
        }
      }

      if (input.imageKey) {
        const current = await prisma.user.findUnique({
          where: { id: ctx.auth.user.id },
          select: { imageKey: true },
        });
        if (current?.imageKey) {
          await utapi.deleteFiles(current.imageKey).catch((err) => {
            console.error(
              "Failed to delete previous avatar",
              current.imageKey,
              err,
            );
          });
        }
      }

      try {
        return await prisma.user.update({
          where: { id: ctx.auth.user.id },
          data: {
            ...(input.username !== undefined
              ? { username: input.username }
              : {}),
            ...(input.bio !== undefined ? { bio: input.bio } : {}),
            ...(input.image !== undefined ? { image: input.image } : {}),
            ...(input.imageKey !== undefined
              ? { imageKey: input.imageKey }
              : {}),
          },
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
            bio: true,
          },
        });
      } catch (err) {
        // Lost the race against a concurrent claim of the same username.
        if (isUniqueConstraintError(err)) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Username already taken",
          });
        }
        throw err;
      }
    }),
});

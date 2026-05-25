import { z } from "zod";
import { UTApi } from "uploadthing/server";
import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const utapi = new UTApi();

export const mediaRouter = createTRPCRouter({
  // Deletes an uploaded file ONLY if no pin or user references it. Used to
  // clean up orphans when a create/update fails after the upload already
  // succeeded. The reference check also prevents one user from deleting
  // another user's in-use file by guessing its key.
  deleteOrphan: protectedProcedure
    .input(z.object({ key: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const [pin, user] = await Promise.all([
        prisma.pin.findFirst({
          where: { imageKey: input.key },
          select: { id: true },
        }),
        prisma.user.findFirst({
          where: { imageKey: input.key },
          select: { id: true },
        }),
      ]);
      if (pin || user) return { deleted: false };

      try {
        await utapi.deleteFiles(input.key);
      } catch (err) {
        console.error("Failed to delete orphan upload", input.key, err);
        return { deleted: false };
      }
      return { deleted: true };
    }),
});

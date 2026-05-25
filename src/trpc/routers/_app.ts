import { commentsRouter } from "@/features/comments/server/routers";
import { likesRouter } from "@/features/likes/server/routers";
import { mediaRouter } from "@/features/media/server/routers";
import { pinsRouter } from "@/features/pins/server/routers";
import { savesRouter } from "@/features/saves/server/routers";
import { usersRouter } from "@/features/users/server/routers";
import { createTRPCRouter } from "@/trpc/init";

export const appRouter = createTRPCRouter({
  pins: pinsRouter,
  saves: savesRouter,
  likes: likesRouter,
  comments: commentsRouter,
  users: usersRouter,
  media: mediaRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

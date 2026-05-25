import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/trpc/routers/_app";

export type RouterOutputs = inferRouterOutputs<AppRouter>;

// A pin as returned by the feed / profile list endpoints (includes author + counts).
export type PinListItem = RouterOutputs["pins"]["getMany"]["items"][number];
export type PinDetail = RouterOutputs["pins"]["getOne"];
export type PinComment = RouterOutputs["comments"]["getByPin"][number];

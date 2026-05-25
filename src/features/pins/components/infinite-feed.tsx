"use client";

import type { ItemContent } from "@virtuoso.dev/masonry";
import { VirtuosoMasonry } from "@virtuoso.dev/masonry";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useColumnCount } from "@/hooks/use-column-count";
import { useIntersection } from "@/hooks/use-intersection";
import { useTRPC } from "@/trpc/client";
import type { PinListItem } from "@/trpc/types";
import { MasonryGrid } from "./masonry-grid";
import { PinCard } from "./pin-card";
import { CATEGORIES, type Category } from "@/lib/constants";

const FeedItemContent: ItemContent<PinListItem> = ({ data }) => (
  <div className="px-2 pb-4">
    <PinCard pin={data} />
  </div>
);

export function InfiniteFeed({
  category,
  search,
}: {
  category?: string;
  search?: string;
}) {
  const trpc = useTRPC();
  const columnCount = useColumnCount();

   const query = useInfiniteQuery(
     trpc.pins.getMany.infiniteQueryOptions(
       {
         limit: 20,
         category: category && CATEGORIES.includes(category as Category) ? (category as Category) : undefined,
         search: search || undefined,
       },
       {
         getNextPageParam: (lastPage) => lastPage.nextCursor,
       },
     ),
   );

  const sentinelRef = useIntersection(
    () => {
      if (query.hasNextPage && !query.isFetchingNextPage) {
        query.fetchNextPage();
      }
    },
    { enabled: query.hasNextPage },
  );

  if (query.isLoading) {
    return (
      <MasonryGrid>
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeletons
            key={i}
            className="w-full rounded-2xl"
            style={{ height: 180 + ((i * 47) % 160) }}
          />
        ))}
      </MasonryGrid>
    );
  }

  const pins = query.data?.pages.flatMap((p) => p.items) ?? [];

  if (pins.length === 0) {
    return (
      <Empty className="py-24">
        <EmptyHeader>
          <EmptyTitle>No pins yet</EmptyTitle>
          <EmptyDescription>
            {search || category
              ? "Try a different search or category."
              : "Be the first to share something. Click Create to upload a pin."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <VirtuosoMasonry
        data={pins}
        columnCount={columnCount}
        useWindowScroll
        ItemContent={FeedItemContent}
        initialItemCount={Math.min(pins.length, 20)}
        className="-mx-2"
      />
      <div ref={sentinelRef} className="h-10" />
      {query.isFetchingNextPage && (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      )}
    </>
  );
}

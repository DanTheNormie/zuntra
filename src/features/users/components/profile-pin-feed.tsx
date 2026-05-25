"use client";

import type { ItemContent } from "@virtuoso.dev/masonry";
import { VirtuosoMasonry } from "@virtuoso.dev/masonry";
import Link from "next/link";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { MasonryGrid } from "@/features/pins/components/masonry-grid";
import { PinCard } from "@/features/pins/components/pin-card";
import { useColumnCount } from "@/hooks/use-column-count";
import { useIntersection } from "@/hooks/use-intersection";
import type { PinListItem } from "@/trpc/types";

const FeedItemContent: ItemContent<PinListItem> = ({ data }) => (
  <div className="px-2 pb-4">
    <PinCard pin={data} />
  </div>
);

/**
 * Infinite, paginated masonry grid for a profile's "Created" / "Saved" tabs.
 * The owning component drives pagination; this only renders state. The
 * sentinel only fires while visible, so the inactive tab never auto-paginates.
 */
export function ProfilePinFeed({
  pins,
  isLoading,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  emptyLabel,
}: {
  pins: PinListItem[];
  isLoading: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  emptyLabel: string;
}) {
  const columnCount = useColumnCount();

  const sentinelRef = useIntersection(
    () => {
      if (hasNextPage && !isFetchingNextPage) fetchNextPage();
    },
    { enabled: hasNextPage },
  );

  if (isLoading) {
    return (
      <MasonryGrid>
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeletons
            key={i}
            className="w-full rounded-2xl"
            style={{ height: 180 + ((i * 53) % 160) }}
          />
        ))}
      </MasonryGrid>
    );
  }

  if (pins.length === 0) {
    return (
      <Empty className="py-16">
        <EmptyHeader>
          <EmptyTitle>Nothing here yet</EmptyTitle>
          <EmptyDescription>
            {emptyLabel}{" "}
            <Link href="/" className="underline">
              Explore pins
            </Link>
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
      {isFetchingNextPage && (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      )}
    </>
  );
}

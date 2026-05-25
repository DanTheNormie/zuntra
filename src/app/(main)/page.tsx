import { CategoryFilter } from "@/features/pins/components/category-filter";
import { InfiniteFeed } from "@/features/pins/components/infinite-feed";
import { HydrateClient, prefetch, trpc } from "@/trpc/server";
import { CATEGORIES, type Category } from "@/lib/constants";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;

    // Prefetch the first page on the server so the feed hydrates with data.
    // The input must mirror InfiniteFeed's query so the cache keys match.
    prefetch(
      trpc.pins.getMany.infiniteQueryOptions(
        {
          limit: 20,
          category: category && CATEGORIES.includes(category as Category) ? (category as Category) : undefined,
          search: q || undefined,
        },
        { getNextPageParam: (lastPage) => lastPage.nextCursor },
      ),
    );

  return (
    <HydrateClient>
      <div className="space-y-5">
        <CategoryFilter />
        {q ? (
          <p className="text-sm text-muted-foreground">
            Results for{" "}
            <span className="font-medium text-foreground">“{q}”</span>
          </p>
        ) : null}
        <InfiniteFeed
          key={`${category ?? ""}-${q ?? ""}`}
          category={category}
          search={q}
        />
      </div>
    </HydrateClient>
  );
}

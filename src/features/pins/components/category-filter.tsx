"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function CategoryFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = searchParams.get("category");

  const select = (category: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (category) params.set("category", category);
    else params.delete("category");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="flex flex-wrap gap-2 overflow-x-auto pb-1">
      <Badge
        onClick={() => select(null)}
        className={cn(
          "cursor-pointer rounded-full px-4 py-1.5 text-sm",
          !active
            ? "bg-foreground text-background"
            : "bg-muted text-foreground hover:bg-muted/70",
        )}
      >
        All
      </Badge>
      {CATEGORIES.map((category) => (
        <Badge
          key={category}
          onClick={() => select(category)}
          className={cn(
            "cursor-pointer rounded-full px-4 py-1.5 text-sm",
            active === category
              ? "bg-foreground text-background"
              : "bg-muted text-foreground hover:bg-muted/70",
          )}
        >
          {category}
        </Badge>
      ))}
    </div>
  );
}

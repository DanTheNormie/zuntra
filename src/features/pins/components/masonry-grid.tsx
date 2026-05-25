import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * CSS columns–based masonry layout. Children should use `break-inside-avoid`
 * (PinCard already does) so cards aren't split across columns.
 */
export function MasonryGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5 [&>*]:mb-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

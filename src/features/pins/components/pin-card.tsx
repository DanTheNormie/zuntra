import Image from "next/image";
import Link from "next/link";
import type { PinListItem } from "@/trpc/types";

export function PinCard({ pin }: { pin: PinListItem }) {
  const handle = pin.user.username ?? pin.user.id;

  return (
    <div className="group break-inside-avoid">
      <Link href={`/pin/${pin.id}`} className="block">
        <div className="relative overflow-hidden rounded-2xl bg-muted">
          <Image
            src={pin.imageUrl}
            alt={pin.title}
            width={pin.width}
            height={pin.height}
            className="h-auto w-full object-cover"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          />
        </div>
      </Link>
      <div className="px-1 pt-2">
        <Link
          href={`/pin/${pin.id}`}
          className="line-clamp-1 text-sm font-medium hover:underline"
        >
          {pin.title}
        </Link>
        <Link
          href={`/${handle}`}
          className="mt-0.5 block text-xs text-muted-foreground hover:underline"
        >
          {pin.user.username ? `@${pin.user.username}` : pin.user.name}
        </Link>
      </div>
    </div>
  );
}

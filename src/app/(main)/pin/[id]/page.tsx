import { PinDetail } from "@/features/pins/components/pin-detail";
import { HydrateClient, prefetch, trpc } from "@/trpc/server";

export default async function PinPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  prefetch(trpc.pins.getOne.queryOptions({ id }));
  return (
    <HydrateClient>
      <PinDetail id={id} />
    </HydrateClient>
  );
}

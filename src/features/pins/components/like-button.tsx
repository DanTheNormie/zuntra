"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HeartIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";

export function LikeButton({
  pinId,
  initialLiked = false,
  initialCount = 0,
  onAuthRequired,
}: {
  pinId: string;
  initialLiked?: boolean;
  initialCount?: number;
  onAuthRequired?: () => void;
}) {
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);

  const toggle = useMutation(
    trpc.likes.toggle.mutationOptions({
      onSuccess: (res) => {
        setLiked(res.liked);
        setCount((c) => c + (res.liked ? 1 : -1));
        // Refresh pin queries (feed + detail counts); local state already
        // updated this button, so no need to invalidate the whole cache.
        queryClient.invalidateQueries(trpc.pins.pathFilter());
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const handleClick = () => {
    if (!session) {
      if (onAuthRequired) {
        onAuthRequired();
      } else {
        router.push("/login");
      }
      return;
    }
    toggle.mutate({ pinId });
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleClick}
      disabled={toggle.isPending}
      className="gap-1.5 rounded-full"
    >
      <HeartIcon
        className={cn("size-5", liked && "fill-red-600 text-red-600")}
      />
      <span className="tabular-nums">{count}</span>
    </Button>
  );
}

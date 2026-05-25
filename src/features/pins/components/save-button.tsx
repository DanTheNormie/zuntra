"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";

export function SaveButton({
  pinId,
  initialSaved = false,
  variant = "overlay",
  onAuthRequired,
}: {
  pinId: string;
  initialSaved?: boolean;
  variant?: "overlay" | "full";
  onAuthRequired?: () => void;
}) {
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const [saved, setSaved] = useState(initialSaved);

  const toggle = useMutation(
    trpc.saves.toggle.mutationOptions({
      onSuccess: (res) => {
        setSaved(res.saved);
        // A save affects both pin counts and the user's saved lists.
        queryClient.invalidateQueries(trpc.pins.pathFilter());
        queryClient.invalidateQueries(trpc.saves.pathFilter());
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

  if (variant === "overlay") {
    return (
      <Button
        size="sm"
        onClick={handleClick}
        disabled={toggle.isPending}
        className={cn(
          "rounded-full font-semibold",
          saved
            ? "bg-foreground text-background hover:bg-foreground/90"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        {saved ? "Unsave" : "Save"}
      </Button>
    );
  }

  return (
    <Button
      onClick={handleClick}
      disabled={toggle.isPending}
      className={cn(
        "rounded-full font-semibold",
        saved
          ? "bg-foreground text-background hover:bg-foreground/90"
          : "bg-primary text-primary-foreground hover:bg-primary/90",
      )}
    >
      {saved ? "Saved" : "Save"}
    </Button>
  );
}

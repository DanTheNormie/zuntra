"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { authClient } from "@/lib/auth-client";
import { useTRPC } from "@/trpc/client";
import { CommentSection } from "./comment-section";
import { LikeButton } from "./like-button";
import { SaveButton } from "./save-button";

export function PinDetail({ id }: { id: string }) {
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const [showAuthDialog, setShowAuthDialog] = useState(false);

  const { data: pin, isLoading } = useQuery(
    trpc.pins.getOne.queryOptions({ id }),
  );

  const remove = useMutation(
    trpc.pins.remove.mutationOptions({
      onSuccess: () => {
        toast.success("Pin deleted");
        queryClient.invalidateQueries(trpc.pins.pathFilter());
        router.push("/");
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <Skeleton className="h-[600px] w-full rounded-3xl" />
      </div>
    );
  }

  if (!pin) {
    return (
      <p className="py-24 text-center text-muted-foreground">Pin not found.</p>
    );
  }

  const handle = pin.user.username ?? pin.user.id;
  const isOwner = session?.user.id === pin.user.id;

  const authRequired = !session ? () => setShowAuthDialog(true) : undefined;

  return (
    <>
      <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border bg-card shadow-sm">
        <div className="grid md:grid-cols-2">
          <div className="flex items-center justify-center bg-muted">
            <Image
              src={pin.imageUrl}
              alt={pin.title}
              width={pin.width}
              height={pin.height}
              className="h-auto max-h-[80vh] w-full object-contain"
              priority
            />
          </div>

          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AuthTooltip show={!session} label="Sign in to like">
                  <LikeButton
                    pinId={pin.id}
                    initialLiked={pin.isLiked}
                    initialCount={pin._count.likes}
                    onAuthRequired={authRequired}
                  />
                </AuthTooltip>
              </div>
              <div className="flex items-center gap-2">
                {isOwner && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove.mutate({ id: pin.id })}
                    disabled={remove.isPending}
                  >
                    <Trash2Icon className="size-5" />
                  </Button>
                )}
                <AuthTooltip show={!session} label="Sign in to save">
                  <SaveButton
                    pinId={pin.id}
                    initialSaved={pin.isSaved}
                    variant="full"
                    onAuthRequired={authRequired}
                  />
                </AuthTooltip>
              </div>
            </div>

            <div>
              <Badge variant="secondary" className="rounded-full">
                {pin.category}
              </Badge>
              <h1 className="mt-2 text-2xl font-bold">{pin.title}</h1>
              {pin.description ? (
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                  {pin.description}
                </p>
              ) : null}
            </div>

            <Link href={`/${handle}`} className="flex items-center gap-3">
              <Avatar className="size-10">
                {pin.user.image ? (
                  <AvatarImage src={pin.user.image} alt={pin.user.name} />
                ) : null}
                <AvatarFallback>
                  {pin.user.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium hover:underline">
                  {pin.user.name}
                </p>
                {pin.user.username ? (
                  <p className="text-xs text-muted-foreground">
                    @{pin.user.username}
                  </p>
                ) : null}
              </div>
            </Link>

            <hr />

            <CommentSection pinId={pin.id} />
          </div>
        </div>
      </div>

      <AlertDialog open={showAuthDialog} onOpenChange={setShowAuthDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign in required</AlertDialogTitle>
            <AlertDialogDescription>
              You need to be signed in to interact with pins. Create a free
              account or log in to like, save, and comment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => router.push("/login")}>
              Log in
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function AuthTooltip({
  show,
  label,
  children,
}: {
  show: boolean;
  label: string;
  children: React.ReactNode;
}) {
  if (!show) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

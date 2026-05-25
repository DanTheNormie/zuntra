"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { useTRPC } from "@/trpc/client";

export function CommentSection({ pinId }: { pinId: string }) {
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const [text, setText] = useState("");

  const commentsQuery = useQuery(
    trpc.comments.getByPin.queryOptions({ pinId }),
  );

  const create = useMutation(
    trpc.comments.create.mutationOptions({
      onSuccess: () => {
        setText("");
        queryClient.invalidateQueries(
          trpc.comments.getByPin.queryFilter({ pinId }),
        );
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const remove = useMutation(
    trpc.comments.remove.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries(
          trpc.comments.getByPin.queryFilter({ pinId }),
        ),
      onError: (err) => toast.error(err.message),
    }),
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      router.push("/login");
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    create.mutate({ pinId, text: trimmed });
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      <h2 className="text-sm font-semibold">
        Comments
        {commentsQuery.data ? ` (${commentsQuery.data.length})` : ""}
      </h2>

      <div className="flex flex-col gap-4">
        {commentsQuery.isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : commentsQuery.data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No comments yet. Start the conversation!
          </p>
        ) : (
          commentsQuery.data?.map((comment) => (
            <div key={comment.id} className="flex items-start gap-3">
              <Avatar className="size-8">
                {comment.user.image ? (
                  <AvatarImage
                    src={comment.user.image}
                    alt={comment.user.name}
                  />
                ) : null}
                <AvatarFallback>
                  {comment.user.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-sm">
                  <span className="font-medium">{comment.user.name}</span>{" "}
                  {comment.text}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(comment.createdAt), {
                    addSuffix: true,
                  })}
                </p>
              </div>
              {session?.user.id === comment.user.id && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => remove.mutate({ id: comment.id })}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              )}
            </div>
          ))
        )}
      </div>

      <form onSubmit={onSubmit} className="mt-auto flex gap-2 pt-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={session ? "Add a comment" : "Log in to comment"}
          maxLength={1000}
        />
        <Button type="submit" disabled={create.isPending || !text.trim()}>
          Post
        </Button>
      </form>
    </div>
  );
}

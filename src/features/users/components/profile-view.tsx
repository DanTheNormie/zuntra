"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";
import { EditProfileDialog } from "./edit-profile-dialog";
import { ProfilePinFeed } from "./profile-pin-feed";

export function ProfileView({ handle }: { handle: string }) {
  const trpc = useTRPC();
  const { data: session } = authClient.useSession();

  const { data: profile, isLoading } = useQuery(
    trpc.users.getProfile.queryOptions({ handle }),
  );

  const enabled = Boolean(profile?.id);
  const userId = profile?.id ?? "";

  const created = useInfiniteQuery(
    trpc.pins.getByUser.infiniteQueryOptions(
      { userId, limit: 20 },
      { enabled, getNextPageParam: (lastPage) => lastPage.nextCursor },
    ),
  );
  const saved = useInfiniteQuery(
    trpc.saves.getByUser.infiniteQueryOptions(
      { userId, limit: 20 },
      { enabled, getNextPageParam: (lastPage) => lastPage.nextCursor },
    ),
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <Skeleton className="size-24 rounded-full" />
        <Skeleton className="h-6 w-40" />
      </div>
    );
  }

  if (!profile) {
    return (
      <p className="py-24 text-center text-muted-foreground">User not found.</p>
    );
  }

  const isOwner = session?.user.id === profile.id;
  const createdPins = created.data?.pages.flatMap((p) => p.items) ?? [];
  const savedPins = saved.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-center gap-3 pt-6 text-center">
        <Avatar
          className={cn("size-24", !profile.image && "border-2 border-border")}
        >
          {profile.image ? (
            <AvatarImage src={profile.image} alt={profile.name} />
          ) : null}
          <AvatarFallback className="text-2xl">
            {profile.name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-2xl font-bold">{profile.name}</h1>
          {profile.username ? (
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
          ) : null}
        </div>
        {profile.bio ? <p className="max-w-md text-sm">{profile.bio}</p> : null}
        <p className="text-sm text-muted-foreground">
          {profile._count.pins} Pins · {profile._count.saves} Saved
        </p>
        {isOwner && (
          <EditProfileDialog
            currentUsername={profile.username}
            currentBio={profile.bio}
            currentImage={profile.image}
            currentName={profile.name}
          />
        )}
      </div>

      <Tabs defaultValue="created">
        <TabsList className="mx-auto">
          <TabsTrigger value="created">Created</TabsTrigger>
          <TabsTrigger value="saved">Saved</TabsTrigger>
        </TabsList>

        <TabsContent value="created" className="mt-6">
          <ProfilePinFeed
            pins={createdPins}
            isLoading={created.isLoading}
            hasNextPage={Boolean(created.hasNextPage)}
            isFetchingNextPage={created.isFetchingNextPage}
            fetchNextPage={created.fetchNextPage}
            emptyLabel="No pins created yet."
          />
        </TabsContent>
        <TabsContent value="saved" className="mt-6">
          <ProfilePinFeed
            pins={savedPins}
            isLoading={saved.isLoading}
            hasNextPage={Boolean(saved.hasNextPage)}
            isFetchingNextPage={saved.isFetchingNextPage}
            fetchNextPage={saved.fetchNextPage}
            emptyLabel="No saved pins yet."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

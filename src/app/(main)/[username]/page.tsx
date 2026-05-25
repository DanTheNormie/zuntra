import { ProfileView } from "@/features/users/components/profile-view";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return <ProfileView handle={decodeURIComponent(username)} />;
}

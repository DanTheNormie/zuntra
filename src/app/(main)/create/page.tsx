import { CreatePinForm } from "@/features/pins/components/create-pin-form";
import { requireAuth } from "@/lib/auth-utils";

export default async function CreatePage() {
  await requireAuth();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Create Pin</h1>
      <CreatePinForm />
    </div>
  );
}

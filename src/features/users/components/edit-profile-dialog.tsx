"use client";

import { useMutation } from "@tanstack/react-query";
import { CameraIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUploadThing } from "@/lib/uploadthing";
import { useTRPC } from "@/trpc/client";
import { CropDialog } from "./crop-dialog";

export function EditProfileDialog({
  currentUsername,
  currentBio,
  currentImage,
  currentName,
}: {
  currentUsername: string | null;
  currentBio: string | null;
  currentImage?: string | null;
  currentName?: string;
}) {
  const trpc = useTRPC();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState(currentUsername ?? "");
  const [bio, setBio] = useState(currentBio ?? "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImage ?? null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { startUpload, isUploading } = useUploadThing("profileImage");

  const update = useMutation(
    trpc.users.updateProfile.mutationOptions({
      onSuccess: (user) => {
        toast.success("Profile updated");
        if (user.username && user.username !== currentUsername) {
          window.location.href = `/${user.username}`;
        } else {
          window.location.reload();
        }
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const cleanup = useMutation(trpc.media.deleteOrphan.mutationOptions());

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset input so the same file can be re-selected after cancel
    e.target.value = "";
    setCropSrc(URL.createObjectURL(file));
  };

  const onCropComplete = (blob: Blob) => {
    setCropSrc(null);
    const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(blob));
  };

  const onCropCancel = () => {
    setCropSrc(null);
  };

  const onSave = async () => {
    let imageUrl: string | undefined;
    let imageKey: string | undefined;

    if (pendingFile) {
      const results = await startUpload([pendingFile]);
      if (!results?.[0]) {
        toast.error("Image upload failed");
        return;
      }
      imageUrl = results[0].url;
      imageKey = results[0].key;
    }

    try {
      await update.mutateAsync({
        username: username.trim() || undefined,
        bio: bio.trim() || undefined,
        ...(imageUrl ? { image: imageUrl, imageKey } : {}),
      });
    } catch {
      // update.onError already surfaced the message; drop the orphaned upload.
      if (imageKey) {
        cleanup.mutate({ key: imageKey });
      }
    }
  };

  const initials = (currentName ?? "U").slice(0, 2).toUpperCase();
  const isBusy = isUploading || update.isPending;

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="rounded-full">
            Edit profile
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-center">
              <button
                type="button"
                className="group relative size-20 rounded-full"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
              >
                <Avatar className="size-20">
                  {previewUrl ? (
                    <AvatarImage src={previewUrl} alt="Profile" />
                  ) : null}
                  <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <CameraIcon className="size-6 text-white" />
                </div>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="your_handle"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder="Tell people about yourself"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={onSave} disabled={isBusy}>
              {isUploading ? "Uploading…" : update.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {cropSrc && (
        <CropDialog
          imageSrc={cropSrc}
          onComplete={onCropComplete}
          onCancel={onCropCancel}
        />
      )}
    </>
  );
}

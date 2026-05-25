"use client";

import { useMutation } from "@tanstack/react-query";
import { ImagePlusIcon, Loader2Icon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES } from "@/lib/constants";
import { useUploadThing } from "@/lib/uploadthing";
import { useTRPC } from "@/trpc/client";

export function CreatePinForm() {
  const router = useRouter();
  const trpc = useTRPC();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("");

  const create = useMutation(
    trpc.pins.create.mutationOptions({
      onSuccess: (pin) => {
        toast.success("Pin created");
        router.push(`/pin/${pin.id}`);
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  // Cleans up the just-uploaded image if creating the pin record fails, so a
  // failed publish doesn't leave an orphaned file in UploadThing.
  const cleanup = useMutation(trpc.media.deleteOrphan.mutationOptions());

  const { startUpload, isUploading } = useUploadThing("pinImage", {
    onUploadError: (err) => {
      toast.error(err.message);
    },
  });

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    const url = URL.createObjectURL(selected);
    setPreview(url);
    const img = new window.Image();
    img.onload = () =>
      setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    img.src = url;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !dimensions) return toast.error("Please choose an image");
    if (!title.trim()) return toast.error("Please add a title");
    if (!category) return toast.error("Please pick a category");

    const uploaded = await startUpload([file]);
    const result = uploaded?.[0];
    if (!result) return; // error already surfaced by onUploadError

    try {
      await create.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        imageUrl: result.ufsUrl,
        imageKey: result.key,
        width: dimensions.width,
        height: dimensions.height,
        category: category as (typeof CATEGORIES)[number],
      });
    } catch {
      // create.onError already surfaced the message; drop the orphaned upload.
      cleanup.mutate({ key: result.key });
    }
  };

  const busy = isUploading || create.isPending;

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2"
    >
      {/* Image picker */}
      <div className="space-y-2">
        <Label>Image</Label>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted/40 transition-colors hover:bg-muted"
        >
          {preview ? (
            <Image
              src={preview}
              alt="Preview"
              fill
              className="object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <ImagePlusIcon className="size-8" />
              <span className="text-sm">Click to choose an image</span>
            </div>
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFileSelect}
        />
      </div>

      {/* Fields */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            placeholder="Add a title"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Tell everyone what your Pin is about"
          />
        </div>

        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" disabled={busy} className="w-full rounded-full">
          {busy ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            "Publish Pin"
          )}
        </Button>
      </div>
    </form>
  );
}

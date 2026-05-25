import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-muted-foreground">
        This page doesn’t exist or may have been moved.
      </p>
      <Button asChild className="rounded-full">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}

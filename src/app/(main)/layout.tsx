import { type ReactNode, Suspense } from "react";
import { AppNavbar } from "@/components/app-navbar";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <Suspense fallback={<div className="h-16 border-b" />}>
        <AppNavbar />
      </Suspense>
      <main className="mx-auto max-w-screen-2xl px-3 py-4 sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  );
}

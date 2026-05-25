import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "sonner"
import { TRPCReactProvider } from "@/trpc/client";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Zuntra — Discover and save visual ideas",
  description:
    "Discover, upload, save, and share visual inspiration on Zuntra.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <TRPCReactProvider>
          <TooltipProvider>
            {children}
            <Toaster
              toastOptions={{
                classNames: {
                  toast:
                    "!bg-card !text-card-foreground !border-border !shadow-sm font-sans",
                  description: "!text-muted-foreground",
                  actionButton: "!bg-primary !text-primary-foreground",
                  cancelButton: "!bg-secondary !text-secondary-foreground",
                  closeButton:
                    "!bg-card !text-muted-foreground !border-border hover:!text-foreground",
                },
              }}
            />
          </TooltipProvider>
        </TRPCReactProvider>
      </body>
    </html>
  );
}

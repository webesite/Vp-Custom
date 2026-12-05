import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "Protected Storefront",
  robots: { index: false, follow: false },
};

export default function UnlockLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}

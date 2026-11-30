import type { Metadata } from "next";
import { ClientSide } from "./providers/ClientSide";
import "./globals.css";

export const metadata: Metadata = {
  title: "Faable Auth + Next.js",
  description: "Sign in with Faable Auth from a Next.js App Router app (PKCE, client side).",
};

// The layout stays a Server Component; only <ClientSide> runs in the browser.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <ClientSide>{children}</ClientSide>
      </body>
    </html>
  );
}

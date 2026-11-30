import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Faable Auth + Next.js (server side)",
  description:
    "Server-side sessions for the Next.js App Router with @faable/auth-js/nextjs.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <main>
          <h1>Faable Auth + Next.js (server side)</h1>
          <nav>
            <a href="/">Home</a>
            <a href="/dashboard">Dashboard</a>
          </nav>
          {children}
        </main>
      </body>
    </html>
  );
}

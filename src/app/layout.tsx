import type { Metadata } from "next";
import "./globals.css";

const FAVICON_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' stop-color='%236366f1'/%3E%3Cstop offset='100%25' stop-color='%2306b6d4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Cpath d='M18 22h28M18 32h18M18 42h12' stroke='%23fff' stroke-width='4.5' stroke-linecap='round'/%3E%3Cpath d='M36 40l5 5 10-12' fill='none' stroke='%23a5f3fc' stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: "PlaybookFlow — Interactive SOP & Playbook Runner",
  description:
    "Turn messy Notion docs and PDFs into interactive, trackable step-by-step SOP playbooks with completion analytics.",
  icons: {
    icon: FAVICON_SVG,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" type="image/svg+xml" href={FAVICON_SVG} />
      </head>
      <body className="min-h-screen bg-[#0b0e14] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}

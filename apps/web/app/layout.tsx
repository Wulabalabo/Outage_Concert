import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Outage Concert",
  description: "Mint Sui outage concert NFTs.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans">{children}</body>
    </html>
  );
}

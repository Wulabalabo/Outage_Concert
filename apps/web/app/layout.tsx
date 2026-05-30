import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Outage Chronicles",
  description: "Mint Sui outage chronicle NFTs.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans">{children}</body>
    </html>
  );
}

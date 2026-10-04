import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Monterra - Mountain Chalets | Website",
  description: "Monterra Mountain Chalets - our website is coming soon.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

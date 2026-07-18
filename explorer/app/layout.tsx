import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "every finnish word",
  description:
    "Filter and search 93,086 Finnish words from the KOTUS nykysuomen sanalista.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

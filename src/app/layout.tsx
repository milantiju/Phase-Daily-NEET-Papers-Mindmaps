import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEET Daily — Practice & Revision",
  description:
    "Editorial notebook-style NEET (UG) daily subject-wise papers, active-recall pop-ups, mindmaps, and 1-page chapter crux sheets.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-[#FAF6EE] text-[#1A1A1A] antialiased">
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#1a73e8",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "ReviewFlow AI · Customer Feedback & Reviews",
  description:
    "Collect customer feedback, delight happy guests, and grow your Google reviews. A fast, premium, mobile-first feedback page for your business.",
  openGraph: {
    title: "ReviewFlow AI · Customer Feedback & Reviews",
    description:
      "Collect customer feedback, delight happy guests, and grow your Google reviews.",
    type: "website",
    siteName: "ReviewFlow AI",
  },
  twitter: {
    card: "summary",
  },
  authors: [{ name: "ReviewFlow AI" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

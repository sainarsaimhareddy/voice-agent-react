import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Campaign audience · Rosemont",
  icons: { icon: "/rosemont.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

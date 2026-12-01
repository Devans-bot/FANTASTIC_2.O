import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Order Submission Portal",
  description: "Form management and order submission portal",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

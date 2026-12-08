import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://triptally.ssh.net.in"),
  title: "TripTally is live — Plan together, travel further",
  description:
    "TripTally is now live. AI itineraries, shared budgets and one-tap expense splitting for group trips. Start planning together at triptally.ssh.net.in.",
  openGraph: {
    title: "TripTally is live",
    description:
      "AI itineraries, shared budgets and one-tap expense splitting for group trips. Now live at triptally.ssh.net.in.",
    url: "https://triptally.ssh.net.in",
    siteName: "TripTally",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TripTally is live",
    description:
      "AI itineraries, shared budgets and one-tap expense splitting for group trips.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased text-brand-ink">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { Urbanist, Gilda_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import FooterSection from "@/components/FooterSection";
import AmbientBackground from "@/components/ui/AmbientBackground";
import CustomCursor from "@/components/ui/CustomCursor";

const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-urbanist",
  display: "swap",
});

const gilda = Gilda_Display({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-gilda",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://triptally.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TripTally — Collaborative Trip Planning & Group Expenses",
    template: "%s | TripTally",
  },
  description:
    "Plan day-by-day itineraries, discover curated destinations with AI, and split group travel expenses effortlessly with TripTally.",
  keywords: [
    "trip planner",
    "travel itinerary",
    "group expense splitting",
    "AI travel planner",
    "TripTally",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: appUrl,
    siteName: "TripTally",
    title: "TripTally — Collaborative Trip Planning & Group Expenses",
    description:
      "Plan day-by-day itineraries, discover curated destinations with AI, and split group travel expenses effortlessly.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TripTally — Collaborative Trip Planning & Group Expenses",
    description:
      "Plan day-by-day itineraries, discover curated destinations with AI, and split group travel expenses effortlessly.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${urbanist.variable} ${gilda.variable}`}>
      <head />
      <body className="font-sans antialiased text-brand-ink">
        <CustomCursor />
        <AmbientBackground />
        <AuthProvider>
          <div className="relative z-10 min-h-screen overflow-x-hidden">
            <Navbar />
            <main>{children}</main>
            <FooterSection />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}

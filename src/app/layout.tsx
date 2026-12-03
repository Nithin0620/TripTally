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

export const metadata: Metadata = {
  title: "TripTally",
  description: "Trip planning and expense tracking application",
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

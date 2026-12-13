import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Image from "next/image";
import { TripProvider } from "@/components/trip-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "India Trip Planner",
  description: "A multi-agent assistant that plans realistic trips across India.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="bg-scenic relative isolate flex min-h-dvh flex-1 flex-col text-white">
          <div aria-hidden="true" className="pointer-events-none fixed inset-0">
            <Image src="/images/taj-mahal.webp" alt="" fill sizes="100vw" preload className="object-cover object-top" />
            <div className="scenic-shade absolute inset-0" />
          </div>
          <div className="relative flex flex-1 flex-col"><TripProvider>{children}</TripProvider></div>
          <footer className="photo-credit relative">
            Taj Mahal, Agra · Photo: <a href="https://commons.wikimedia.org/wiki/File:Reflection_of_the_Taj_Mahal.jpg" target="_blank" rel="noopener noreferrer">Nelson C Simon</a>
            {" · "}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>
            {" · Resized, cropped and shaded."}
          </footer>
        </div>
      </body>
    </html>
  );
}

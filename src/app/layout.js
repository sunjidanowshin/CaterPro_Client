import { Geist, Geist_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import Toaster from "@/components/Toaster";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "CaterPro",
  description: "Catering service management platform for customers and caterers.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="caterpro"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Navbar />
        <div className="flex flex-1 flex-col">{children}</div>
        <Toaster />
      </body>
    </html>
  );
}

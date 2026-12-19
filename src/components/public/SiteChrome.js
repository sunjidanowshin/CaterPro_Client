"use client";

import { usePathname } from "next/navigation";
import AssistantChat from "@/components/chat/AssistantChat";
import Navbar from "@/components/Navbar";
import Footer from "@/components/public/Footer";

const BARE_ROUTES = ["/login", "/register", "/unauthorized"];

export default function SiteChrome({ children }) {
  const pathname = usePathname();
  const isBare =
    pathname.startsWith("/dashboard") || BARE_ROUTES.includes(pathname);

  if (isBare) {
    return <div className="flex min-h-screen flex-col">{children}</div>;
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Navbar />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
      <AssistantChat />
    </div>
  );
}

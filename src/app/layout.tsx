import type { Metadata } from "next";
import "./globals.css";
import { CartContextProvider } from "./CartContextProvider";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { AuthContextProvider } from "./AuthContextProvider";
import { Toaster } from "sonner";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "E-Commerce Store",
    template: "%s | E-Commerce Store",
  },
  description:
    "Modern Full-Stack E-Commerce Platform built with Next.js featuring electronics, accessories, and secure Stripe checkout.",
  openGraph: {
    type: "website",
    siteName: "E-Commerce Store",
    title: "E-Commerce Store",
    description:
      "Discover the best tech products, accessories, and smart devices with fast shipping and secure checkout.",
  },
  twitter: {
    card: "summary_large_image",
    title: "E-Commerce Store",
    description:
      "Discover the best tech products, accessories, and smart devices with fast shipping and secure checkout.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-50 flex flex-col min-h-screen">
        <AuthContextProvider>
          <CartContextProvider>
            <header>
              <Navbar />
            </header>
            <main className="flex-grow">{children}</main>
          </CartContextProvider>
        </AuthContextProvider>
        <Footer />
        <Toaster richColors position="bottom-center" />
      </body>
    </html>
  );
}

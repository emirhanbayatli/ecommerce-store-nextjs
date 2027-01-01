import type { Metadata } from "next";
import "./globals.css";
import { CartContextProvider } from "./CartContextProvider";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { AuthContextProvider } from "./AuthContextProvider";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "E-Commerce Store",
  description: "Modern Full-Stack E-Commerce Platform built with Next.js",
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

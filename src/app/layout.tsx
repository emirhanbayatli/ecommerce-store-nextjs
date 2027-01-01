import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { getServerLocale } from "@/i18n/server";
import { getSessionUser } from "@/utils/serverAuth";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { logger } from "@/utils/logger";
import { LocaleContextProvider } from "./LocaleContextProvider";
import { Theme, ThemeContextProvider } from "./ThemeContextProvider";
import { CartContextProvider } from "./CartContextProvider";
import { WishlistContextProvider } from "./WishlistContextProvider";
import { CompareContextProvider } from "./CompareContextProvider";
import { CompareBar } from "./components/CompareBar";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { AuthContextProvider, AuthUser } from "./AuthContextProvider";
import { Toaster } from "sonner";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(!t){var m=document.cookie.match(/(?:^|; )NEXT_THEME=([^;]+)/);t=m?m[1]:null;}if(t==='dark'){document.documentElement.classList.add('dark');}else if(t==='light'){document.documentElement.classList.remove('dark');}}catch(e){console.warn('Theme init skipped',e);}})();`;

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [initialLocale, cookieStore, sessionUser] = await Promise.all([
    getServerLocale(),
    cookies(),
    getSessionUser(),
  ]);

  const rawTheme = cookieStore.get("NEXT_THEME")?.value;
  const initialTheme: Theme = rawTheme === "dark" ? "dark" : "light";

  let initialUser: AuthUser | null = null;
  let initialRole: string | null = null;

  if (sessionUser) {
    initialRole = sessionUser.role;
    let firstName: string | null = null;
    let lastName: string | null = null;
    let fullName: string | null = null;
    let phone: string | null = null;

    try {
      const snap = await getAdminDb()
        .collection("users")
        .doc(sessionUser.uid)
        .get();
      if (snap.exists) {
        const data = snap.data() ?? {};
        firstName = typeof data.firstName === "string" ? data.firstName : null;
        lastName = typeof data.lastName === "string" ? data.lastName : null;
        const combined = [firstName, lastName].filter(Boolean).join(" ");
        fullName =
          typeof data.fullName === "string" && data.fullName.trim()
            ? data.fullName.trim()
            : combined || null;
        phone = typeof data.phone === "string" ? data.phone : null;
      }
    } catch (error) {
      logger.warn("RootLayout", "Failed to prefetch user profile", error);
    }

    initialUser = {
      id: sessionUser.uid,
      email: sessionUser.email,
      firstName,
      lastName,
      fullName,
      phone,
    };
  }

  return (
    <html
      lang={initialLocale}
      className={initialTheme === "dark" ? "dark" : undefined}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased bg-gray-50 dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 flex flex-col min-h-screen transition-colors">
        <LocaleContextProvider initialLocale={initialLocale}>
          <ThemeContextProvider initialTheme={initialTheme}>
            <AuthContextProvider
              initialUser={initialUser}
              initialRole={initialRole}
            >
              <CartContextProvider>
                <WishlistContextProvider>
                  <CompareContextProvider>
                    <header>
                      <Navbar />
                    </header>
                    <main className="flex-grow">{children}</main>
                    <Footer />
                    <CompareBar />
                  </CompareContextProvider>
                </WishlistContextProvider>
              </CartContextProvider>
            </AuthContextProvider>
          </ThemeContextProvider>
        </LocaleContextProvider>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}

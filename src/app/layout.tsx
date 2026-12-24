import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/SiteChrome";
import { CartProvider } from "@/lib/cart-store";
import { AdminProvider } from "@/lib/admin-store";
import { WishlistProvider } from "@/lib/wishlist-store";
import { CompareProvider } from "@/lib/compare-store";
import { UserProvider } from "@/lib/user-store";
import { ToastProvider } from "@/lib/toast-store";
import { siteUrl } from "@/lib/site-url";
import { getProductEdits } from "@/lib/catalog-server";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const siteName = "Oorvi Diamonds";
const defaultTitle = "Oorvi Diamonds — Fine Diamond Jewellery";
const defaultDescription = "Certified diamonds set in 18K gold — handcrafted fine jewellery for every occasion.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s",
  },
  description: defaultDescription,
  alternates: { canonical: "./" }, // each page's own path
  openGraph: {
    siteName,
    title: defaultTitle,
    description: defaultDescription,
    type: "website",
    locale: "en_IN",
    images: [{ url: "/brand/oorvi-logo.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [{ url: "/brand/oorvi-logo.png" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jost.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ivory text-ink">
        <AdminProvider initialProductEdits={await getProductEdits()}>
          <UserProvider>
            <ToastProvider>
              <CartProvider>
                <WishlistProvider>
                  <CompareProvider>
                    <SiteChrome>{children}</SiteChrome>
                  </CompareProvider>
                </WishlistProvider>
              </CartProvider>
            </ToastProvider>
          </UserProvider>
        </AdminProvider>
      </body>
    </html>
  );
}

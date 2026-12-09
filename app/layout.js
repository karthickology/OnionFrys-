
import "./globals.css";
import Script from "next/script";
import TrackingInitializer from "@/components/tracking-initializer";
import CartSync from "@/components/cart-sync";

export const metadata = {
  metadataBase: new URL("https://onionfrys.store"),

  title: {
    default: "OnionFrys | Discover Something Different",
    template: "%s | OnionFrys",
  },

  description:
    "Discover unique products and digital finds at OnionFrys. Explore interesting products, creative discoveries and digital essentials.",

  applicationName: "OnionFrys",

  openGraph: {
    type: "website",
    siteName: "OnionFrys",
    title: "OnionFrys | Discover Something Different",
    description:
      "Explore unique products and digital finds at OnionFrys.",
    url: "https://onionfrys.store",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "OnionFrys - Discover Something Different",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "OnionFrys | Discover Something Different",
    description:
      "Explore unique products and digital finds at OnionFrys.",
    images: ["/opengraph-image"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-KWNRVJNN');
            `,
          }}
        />

        <TrackingInitializer />
        <CartSync />

        {children}
      </body>
    </html>
  );
}

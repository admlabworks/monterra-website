import type { Metadata } from "next";
import { Afacad_Flux } from "next/font/google";
import localFont from "next/font/local";
import { hamburgerOverlayHtml } from "@/components/sections";
import "./theme.css";
import "./globals.css";

const afacad = Afacad_Flux({
  subsets: ["latin"],
  variable: "--font-afacad-flux",
  weight: "variable",
  display: "swap",
});

const caviarDreams = localFont({
  src: "../public/media/fonts/CaviarDreams_Bold.woff",
  variable: "--font-caviar-dreams",
  weight: "700",
  display: "block",
});

const easternHarrogate = localFont({
  src: "../public/media/fonts/Eastern_Harrogate.otf",
  variable: "--font-eastern-harrogate",
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://staymonterra.com"),
  title: "Monterra Mountain Chalets | Hill Country Chalets in Galaha, Sri Lanka",
  description:
    "Three wooden mountain chalets in Galaha, Sri Lanka. Cool mornings, misty hill views and quiet evenings, far from the ordinary. Book your stay.",
  alternates: { canonical: "https://staymonterra.com" },
  openGraph: {
    type: "website",
    title: "Monterra Mountain Chalets | Hill Country Chalets in Galaha, Sri Lanka",
    description:
      "Three wooden mountain chalets in Galaha, Sri Lanka. Cool mornings, misty hill views and quiet evenings, far from the ordinary. Book your stay.",
    url: "https://staymonterra.com",
    siteName: "Monterra Mountain Chalets",
    images: [
      {
        url: "https://res.cloudinary.com/ikez3gao/image/upload/v1793928858/monterra/images/og-chalets-dusk.jpg",
        width: 1200,
        height: 630,
        alt: "The three Monterra mountain chalets at dusk, Galaha, Sri Lanka",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  other: { "apple-mobile-web-app-title": "Monterra Mountain Chalets" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-US"
      className={`${afacad.variable} ${caviarDreams.variable} ${easternHarrogate.variable} no-js`}
    >
      <body className="home wp-singular page-template-default page page-id-10 wp-custom-logo wp-embed-responsive wp-theme-general-block-wp">
        <div dangerouslySetInnerHTML={{ __html: hamburgerOverlayHtml }} />
        <div id="page" className="site">
          <div className="site-inner">{children}</div>
        </div>
      </body>
    </html>
  );
}

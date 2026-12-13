import type { Metadata, Viewport } from "next";
import { Archivo, Chakra_Petch, JetBrains_Mono } from "next/font/google";
import { ThemeScript } from "@/components/site/ThemeScript";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_URL, THEME_COLOR } from "@/lib/site";
import "./globals.css";

// Square, chamfered letterforms closest to the UTC mark.
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra-petch",
  subsets: ["latin"],
  weight: ["700"],
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["500", "700"],
  // Italic for the gallery lightbox's command line.
  style: ["normal", "italic"],
});

// Site-wide defaults. Pages set their own title, description, canonical URL
// and Open Graph/Twitter text through pageMetadata() (lib/metadata.ts); the
// shared images come from app/opengraph-image.tsx and the segments' own.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "education",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_AE",
    url: "/",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The inline script sets data-theme before React hydrates, hence
    // suppressHydrationWarning on <html>.
    <html
      lang="en"
      className={`${chakraPetch.variable} ${archivo.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      {/* The public site's chrome (intro, cursor, header) is in app/(site)/layout.tsx;
          the admin portal has its own in app/admin/layout.tsx. */}
      <body className="min-h-full">{children}</body>
    </html>
  );
}

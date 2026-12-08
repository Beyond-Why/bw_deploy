import type { Metadata } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { ProfileProvider } from "@/contexts/ProfileContext";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getProfileById } from "@/lib/profile";
import { SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

/* ── FONTS ── */
// Self-hosted (src/fonts, SIL Open Font License): the build never fetches
// from Google, so a new upstream version can't change the class names
// between the server and client builds. Latin subsets, as before.
const dmSerifDisplay = localFont({
  src: [
    { path: "../fonts/dm-serif-display-latin.woff2", weight: "400", style: "normal" },
    { path: "../fonts/dm-serif-display-italic-latin.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-dm-serif",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const lora = localFont({
  src: [
    { path: "../fonts/lora-latin.woff2", weight: "400 700", style: "normal" },
    { path: "../fonts/lora-italic-latin.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-lora",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

/* The italic cuts for PullQuote, Lesson and Closer. The main families above
   carry them too, so any other italic (e.g. Lora <em>) gets the real cut. */
const dmSerifDisplayItalic = localFont({
  src: "../fonts/dm-serif-display-italic-latin.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-dm-serif-italic",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const loraItalic = localFont({
  src: "../fonts/lora-italic-latin.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-lora-italic",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const inter = localFont({
  src: "../fonts/inter-latin.woff2",
  weight: "400 600",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

/* ── METADATA ── */
// Pages set a bare title; the template adds the site name. Nested objects
// (openGraph, twitter) are replaced, not merged, by a page that sets its
// own — see pageMetadata() in lib/seo.ts. The homepage's canonical and
// og:url live on app/page.tsx, not here: anything set here is inherited
// by every route (sign-in, 404s, …) that doesn't override it.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  icons: {
    icon: [
      {
        url: "/logo/apertures-light-favicon-512.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/logo/apertures-ink-favicon-512.png",
        media: "(prefers-color-scheme: light)",
      },
    ],
  },
};

/* ── ROOT LAYOUT ── */
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Seeds ProfileContext so the navbar/dropdown avatar renders correctly
  // on first paint — getProfileById is React-cache-deduped, so this
  // doesn't add a DB round trip beyond what Navigation already does.
  const user = await getCurrentUser();
  const profile = user ? await getProfileById(user.id) : null;

  return (
    <html
      lang="en"
      className={`${dmSerifDisplay.variable} ${lora.variable} ${inter.variable} ${dmSerifDisplayItalic.variable} ${loraItalic.variable}`}
      // ThemeProvider applies data-theme to document.documentElement (this
      // <html> tag, not <body>) after mount — setting it here too means
      // the correct value is already present in the server-rendered
      // markup, so dark-mode tokens resolve correctly from first paint
      // instead of waiting on that client effect.
      data-theme="dark"
      suppressHydrationWarning
    >
      <head>
        {/* Belt-and-suspenders against a pre-hydration flash: fires before
            any JS runs, so <body>'s hardcoded background (see globals.css)
            is backed up even if this stylesheet hasn't loaded yet. */}
        <style>{`html, body { background: #0d0d0d; }`}</style>
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <ToastProvider>
            <ProfileProvider initialAvatarUrl={profile?.avatarUrl ?? null}>
              <Navigation />
              <main>{children}</main>
              <Footer />
            </ProfileProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next"
import { Geist_Mono, Space_Grotesk } from "next/font/google"

import "@/styles/globals.css"

import {
  authorName,
  authorUrl,
  siteDescription,
  siteName,
  siteUrl,
} from "@/lib/site"
import { cn } from "@/lib/utils"
import { Toaster } from "@/components/ui/sonner"
import { PageGuard } from "@/components/page-guard"

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "Orbis — Mathematical String Art Generator",
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  authors: [{ name: authorName, url: authorUrl }],
  keywords: [
    "mathematical string art",
    "modular multiplication",
    "times table visualization",
    "generative art",
    "geometric art",
    "math art generator",
  ],
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      {
        url: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  other: {
    "msapplication-TileColor": "#09090b",
    "msapplication-TileImage": "/mstile-150x150.png",
  },
  category: "education",
  creator: authorName,
  publisher: authorName,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Orbis — Mathematical String Art Generator",
    description: siteDescription,
    url: "/",
    siteName,
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Orbis Mathematical Art",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Orbis — Mathematical String Art Generator",
    description: siteDescription,
    images: ["/og-image.jpg"],
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "dark antialiased",
        fontMono.variable,
        "font-sans",
        spaceGrotesk.variable
      )}
    >
      <body>
        <PageGuard />
        {children}
        <Toaster />
      </body>
    </html>
  )
}

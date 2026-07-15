import { Geist_Mono, Space_Grotesk } from "next/font/google"
import type { Metadata, Viewport } from "next"

import "./globals.css"
import { ZoomGuard } from "@/components/zoom-guard"
import { cn } from "@/lib/utils"
import { siteDescription, siteName, siteUrl } from "@/lib/site"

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
  category: "education",
  creator: siteName,
  publisher: siteName,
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
        url: "/og-image.png",
        width: 1024,
        height: 1024,
        alt: "Orbis Mathematical Art",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Orbis — Mathematical String Art Generator",
    description: siteDescription,
    images: ["/og-image.png"],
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
        <ZoomGuard />
        {children}
      </body>
    </html>
  )
}

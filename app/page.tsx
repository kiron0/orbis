import type { Metadata } from "next"
import { siteConfig } from "@/config"

import { verifyShareToken } from "@/lib/share-token"
import OrbisPage from "@/components/orbis-page"

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const params = await searchParams
  const token = params.share
  if (typeof token !== "string") return {}

  const pattern = await verifyShareToken(token)
  if (!pattern) return {}

  const title = pattern.title
  const metadataTitle = `${title} | ${siteConfig.name}`
  const description = `${title} — mathematical string art with k=${pattern.state.k} and n=${pattern.state.n}. View it on ${siteConfig.name}.`
  const pageUrl = new URL("/", siteConfig.url)
  pageUrl.searchParams.set("share", token)
  const imageUrl = new URL("/og", siteConfig.url)
  imageUrl.searchParams.set("share", token)

  return {
    title: { absolute: metadataTitle },
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title: metadataTitle,
      description,
      url: pageUrl,
      siteName: siteConfig.name,
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${title} — ${siteConfig.name} mathematical string art`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: metadataTitle,
      description,
      images: [imageUrl],
    },
  }
}

export default function Page() {
  return <OrbisPage />
}

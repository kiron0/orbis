import type { Metadata } from "next"

import { verifyShareToken } from "@/lib/share-token"
import { siteName, siteUrl } from "@/lib/site"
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
  const metadataTitle = `${title} | ${siteName}`
  const description = `${title} — mathematical string art with k=${pattern.state.k} and n=${pattern.state.n}. View it on ${siteName}.`
  const pageUrl = new URL("/", siteUrl)
  pageUrl.searchParams.set("share", token)
  const imageUrl = new URL("/og", siteUrl)
  imageUrl.searchParams.set("share", token)

  return {
    title: { absolute: metadataTitle },
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title: metadataTitle,
      description,
      url: pageUrl,
      siteName,
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${title} — ${siteName} mathematical string art`,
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

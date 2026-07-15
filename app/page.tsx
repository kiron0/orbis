import type { Metadata } from "next"

import { verifyShareToken } from "@/lib/share-jwt"
import { siteName } from "@/lib/site"
import OrbisPage from "@/components/orbis-page"

interface PageProps {
  searchParams: Promise<{ share?: string | string[] }>
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const share = (await searchParams).share
  if (typeof share !== "string") return {}

  const shared = verifyShareToken(share)
  if (!shared?.title) return {}
  const title = `${shared.title} | ${siteName}`

  return {
    title: { absolute: title },
    openGraph: { title },
    twitter: { title },
  }
}

export default function Page() {
  return <OrbisPage />
}

import type { Metadata } from "next"

import { verifyShareToken } from "@/lib/share-jwt"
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

  return {
    title: shared.title,
    openGraph: { title: shared.title },
    twitter: { title: shared.title },
  }
}

export default function Page() {
  return <OrbisPage />
}

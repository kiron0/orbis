import Link from "next/link"
import { siteConfig } from "@/config"

export default function NotFound() {
  return (
    <main className="bg-background flex h-svh items-center justify-center px-6 text-center text-neutral-800 dark:text-white">
      <div className="max-w-md">
        <p className="font-mono text-xs tracking-[0.25em] text-rose-500 uppercase dark:text-rose-400">
          404 Not Found
        </p>
        <h1 className="mt-3 text-2xl font-semibold">Page does not exist</h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-white/55">
          The link you followed might be broken, or the page has been removed.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg border border-black/10 bg-neutral-50 px-4 py-2 text-sm transition-colors hover:bg-neutral-100 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15"
        >
          Open {siteConfig.name}
        </Link>
      </div>
    </main>
  )
}

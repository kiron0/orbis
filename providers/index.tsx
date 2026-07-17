"use client"

import * as React from "react"
import dynamic from "next/dynamic"

import { Toaster } from "@/components/ui/sonner"
import { PageGuard } from "@/components/page-guard"

import { ThemeProvider } from "./theme-provider"

const Analytics = dynamic(
  () =>
    import("@vercel/analytics/next").then((mod) => ({
      default: mod.Analytics,
    })),
  {
    ssr: false,
  }
)

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      disableTransitionOnChange
    >
      <PageGuard />
      <main>{children}</main>
      <Toaster />
      <Analytics />
    </ThemeProvider>
  )
}

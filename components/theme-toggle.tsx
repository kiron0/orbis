"use client"

import * as React from "react"
import { useThemeTransition } from "@/providers/theme-provider"
import { MoonIcon, SunIcon } from "lucide-react"

import { useMounted } from "@/hooks/use-mounted"

export function ThemeToggle() {
  const { toggleTheme } = useThemeTransition()
  const isMounted = useMounted()

  const handleToggle = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      const rect = event.currentTarget.getBoundingClientRect()
      toggleTheme({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      })
    },
    [toggleTheme]
  )

  if (!isMounted) {
    return (
      <button
        type="button"
        className="text-primary bg-primary/5 hover:bg-primary/10 cursor-pointer rounded-lg p-2 transition-colors"
        aria-label="Toggle theme"
        disabled
      >
        <span className="block h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Toggle theme</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Toggle theme"
      className="text-primary bg-primary/5 hover:bg-primary/10 cursor-pointer rounded-lg p-2 transition-colors"
    >
      <SunIcon className="hidden h-4 w-4 dark:block" />
      <MoonIcon className="block h-4 w-4 dark:hidden" />
      <span className="sr-only">Toggle theme</span>
    </button>
  )
}

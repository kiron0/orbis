import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-7", className)}
    >
      <path
        d="M12 3.75 17.83 17.83M19.14 7.88 9.86 19.97M19.14 16.13 4.03 14.14M12 20.25 6.17 6.17M4.86 16.13 14.14 4.03M4.86 7.88 19.97 9.86"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle
        cx="12"
        cy="12"
        r="8.25"
        stroke="currentColor"
        strokeWidth="1.55"
      />
      <circle
        cx="12"
        cy="20.25"
        r="1.75"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle
        cx="4.86"
        cy="7.88"
        r="1.75"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle
        cx="19.14"
        cy="7.88"
        r="2.1"
        fill="var(--primary)"
        stroke="var(--primary)"
        strokeWidth="1.5"
      />
    </svg>
  )
}

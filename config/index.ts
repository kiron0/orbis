const deploymentUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000"

const name = "Orbis"

export const siteConfig = {
  name,
  title: `${name} — Mathematical String Art Generator`,
  description:
    "Create interactive mathematical string art with modular multiplication. Customize points, multipliers, colors, and animation, then export your design.",
  url: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? deploymentUrl),
  author: {
    name: "Toufiq Hasan Kiron",
    url: "https://kiron.dev",
  },
} as const

const deploymentUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000"

export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? deploymentUrl
)
export const siteName = "Orbis"
export const siteTitle = `${siteName} — Mathematical String Art Generator`
export const siteDescription =
  "Create interactive mathematical string art with modular multiplication. Customize points, multipliers, colors, and animation, then export your design."
export const authorName = "Toufiq Hasan Kiron"
export const authorUrl = "https://kiron.dev"

// The public address used in the sitemap, robots.txt and canonical links. Vercel sets
// VERCEL_PROJECT_PRODUCTION_URL to the production domain; VERCEL_URL is a different
// address for every deployment, so it must not be used here.
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

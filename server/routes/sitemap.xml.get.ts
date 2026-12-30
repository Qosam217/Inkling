const PUBLIC_ROUTES = ['/', '/engineering', '/programmer', '/personal'] as const

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const siteUrl = String(config.public.siteUrl || 'https://example.com').replace(/\/+$/, '')

  const urlEntries = PUBLIC_ROUTES.map((route) => {
    const loc = `${siteUrl}${route === '/' ? '/' : route}`
    return `  <url>\n    <loc>${loc}</loc>\n  </url>`
  }).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return xml
})

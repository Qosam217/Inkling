export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],

  typescript: {
    nodeTsConfig: {
      compilerOptions: {
        types: ['node'],
      },
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Qosam Imaduddin',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#111110' },
        {
          name: 'description',
          content: 'Multi-domain portfolio of Qosam Imaduddin — Nuclear Engineering, Software Engineering, and Personal Work.',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap',
        },
      ],
    },
  },

  nitro: {
    preset: process.env.NITRO_PRESET || (process.env.VERCEL ? 'vercel' : undefined),
    prerender: {
      crawlLinks: false,
      routes: ['/', '/engineering', '/programmer', '/personal', '/sitemap.xml'],
      ignore: ['/login', '/studio', '/studio/**', '/api/**'],
    },
  },

  routeRules: {
    // Public routes — static prerendered HTML, zero DB connection
    '/': { prerender: true },
    '/engineering': { prerender: true },
    '/programmer': { prerender: true },
    '/personal': { prerender: true },
    '/sitemap.xml': { prerender: true },

    // Private routes — dynamic SSR with strict anti-indexing headers
    '/login': {
      ssr: true,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
    '/studio': {
      ssr: true,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
    '/studio/**': {
      ssr: true,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
    '/api/**': {
      cors: false,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
  },

  // Strict secret hygiene: never put Supabase keys or tokens in runtimeConfig.public
  runtimeConfig: {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    adminEmail: process.env.ADMIN_EMAIL || '',
    studioSignedUrlTtlSeconds: Number(process.env.STUDIO_SIGNED_URL_TTL_SECONDS || 180),
    studioEmbedAllowlist: process.env.STUDIO_EMBED_ALLOWLIST || '',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://example.com',
      githubUsername: process.env.NUXT_PUBLIC_GITHUB_USERNAME || 'Qosam217',
    },
  },
})

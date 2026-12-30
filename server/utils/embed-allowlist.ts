import { z } from 'zod'

export const DEFAULT_EMBED_ALLOWLIST = [
  'observablehq.com',
  'public.tableau.com',
  'plotly.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
  'www.desmos.com',
  'www.geogebra.org',
] as const

export function parseEmbedAllowlist(raw?: string | null): string[] {
  const entries = String(raw || '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter((host) => host.length > 0 && !host.includes('*') && !host.includes('/'))
  return entries.length > 0 ? entries : [...DEFAULT_EMBED_ALLOWLIST]
}

export function validateEmbedUrl(
  rawUrl: string,
  allowlist: string[] = [...DEFAULT_EMBED_ALLOWLIST],
): { ok: true; url: string; hostname: string } | { ok: false; reason: string } {
  let parsed: URL
  try {
    parsed = new URL(String(rawUrl || '').trim())
  } catch {
    return { ok: false, reason: 'Invalid URL format.' }
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTPS embed URLs are permitted.' }
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Embedded credentials are not allowed.' }
  }

  const hostname = parsed.hostname.toLowerCase()
  const allowed = allowlist.some((entry) => {
    const normalized = entry.trim().toLowerCase()
    return hostname === normalized || hostname.endsWith(`.${normalized}`)
  })

  if (!allowed) {
    return {
      ok: false,
      reason: `Hostname "${hostname}" is not in the configured embed allowlist.`,
    }
  }

  return {
    ok: true,
    url: parsed.toString(),
    hostname,
  }
}

export const externalEmbedSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(160),
  provider: z.string().trim().min(1).max(60).optional().default('external'),
  url: z.string().trim().url().max(2048),
  height: z.coerce.number().int().min(200).max(900).optional().default(420),
  caption: z.string().trim().max(400).optional().default(''),
})

export type ExternalEmbedItem = z.infer<typeof externalEmbedSchema>

export function validateExternalEmbeds(
  embeds: unknown,
  rawAllowlist?: string | null,
): { ok: true; embeds: ExternalEmbedItem[] } | { ok: false; reason: string } {
  const listSchema = z.array(externalEmbedSchema).max(20)
  const parsed = listSchema.safeParse(embeds ?? [])
  if (!parsed.success) {
    return { ok: false, reason: 'Invalid external_embeds payload.' }
  }

  const allowlist = parseEmbedAllowlist(rawAllowlist)
  const validated: ExternalEmbedItem[] = []

  for (const item of parsed.data) {
    const check = validateEmbedUrl(item.url, allowlist)
    if (!check.ok) {
      return { ok: false, reason: `Embed "${item.title}": ${check.reason}` }
    }
    validated.push({
      ...item,
      url: check.url,
    })
  }

  return { ok: true, embeds: validated }
}

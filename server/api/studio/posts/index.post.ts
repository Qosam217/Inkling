import { z } from 'zod'
import { requireStudioAdmin } from '../../../utils/auth'
import { validateExternalEmbeds } from '../../../utils/embed-allowlist'
import { createSupabaseUserClient } from '../../../utils/supabase'

const createPostSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(160).optional(),
  kind: z.enum(['thought', 'research']).default('thought'),
  domain: z.enum(['engineering', 'programmer', 'personal', 'general']).default('general'),
  status: z.enum(['draft', 'archived', 'promoted']).default('draft'),
  summary: z.string().trim().max(1000).optional().nullable(),
  body_mdx: z.string().max(200_000).default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(25).default([]),
  external_embeds: z.array(z.unknown()).default([]),
})

function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140) || `note-${Date.now()}`
}

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const config = useRuntimeConfig(event)
  const body = await readBody(event)

  const parsed = createPostSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid post payload.',
    })
  }

  const embedCheck = validateExternalEmbeds(parsed.data.external_embeds, String(config.studioEmbedAllowlist || ''))
  if (!embedCheck.ok) {
    throw createError({ statusCode: 400, statusMessage: embedCheck.reason })
  }

  const slug = normalizeSlug(parsed.data.slug || parsed.data.title)
  const supabase = createSupabaseUserClient(admin.accessToken, event)

  const { data, error } = await supabase
    .from('posts')
    .insert({
      owner_id: admin.userId,
      title: parsed.data.title,
      slug,
      kind: parsed.data.kind,
      domain: parsed.data.domain,
      status: parsed.data.status,
      summary: parsed.data.summary ?? null,
      body_mdx: parsed.data.body_mdx,
      tags: Array.from(new Set(parsed.data.tags)),
      external_embeds: embedCheck.embeds,
      promoted_at: parsed.data.status === 'promoted' ? new Date().toISOString() : null,
    })
    .select('*')
    .single()

  if (error) {
    throw createError({
      statusCode: error.code === '23505' ? 409 : 500,
      statusMessage: error.code === '23505' ? 'A post with that slug already exists.' : error.message,
    })
  }

  setResponseStatus(event, 201)
  return { item: data }
})

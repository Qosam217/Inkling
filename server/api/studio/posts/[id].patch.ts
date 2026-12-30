import { z } from 'zod'
import { requireStudioAdmin } from '../../../utils/auth'
import { validateExternalEmbeds } from '../../../utils/embed-allowlist'
import { createSupabaseUserClient } from '../../../utils/supabase'

const updatePostSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().min(1).max(160).optional(),
  kind: z.enum(['thought', 'research']).optional(),
  domain: z.enum(['engineering', 'programmer', 'personal', 'general']).optional(),
  status: z.enum(['draft', 'archived', 'promoted']).optional(),
  summary: z.string().trim().max(1000).optional().nullable(),
  body_mdx: z.string().max(200_000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(25).optional(),
  external_embeds: z.array(z.unknown()).optional(),
})

function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140)
}

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const config = useRuntimeConfig(event)
  const id = String(getRouterParam(event, 'id') || '').trim()
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing post id.' })
  }

  const body = await readBody(event)
  const parsed = updatePostSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid update payload.',
    })
  }

  const patch: Record<string, unknown> = {}
  if (parsed.data.title !== undefined) patch.title = parsed.data.title
  if (parsed.data.slug !== undefined) {
    const slug = normalizeSlug(parsed.data.slug)
    if (!slug) throw createError({ statusCode: 400, statusMessage: 'Invalid slug.' })
    patch.slug = slug
  }
  if (parsed.data.kind !== undefined) patch.kind = parsed.data.kind
  if (parsed.data.domain !== undefined) patch.domain = parsed.data.domain
  if (parsed.data.status !== undefined) {
    patch.status = parsed.data.status
    if (parsed.data.status === 'promoted') {
      patch.promoted_at = new Date().toISOString()
    }
  }
  if (parsed.data.summary !== undefined) patch.summary = parsed.data.summary
  if (parsed.data.body_mdx !== undefined) patch.body_mdx = parsed.data.body_mdx
  if (parsed.data.tags !== undefined) patch.tags = Array.from(new Set(parsed.data.tags))

  if (parsed.data.external_embeds !== undefined) {
    const embedCheck = validateExternalEmbeds(
      parsed.data.external_embeds,
      String(config.studioEmbedAllowlist || ''),
    )
    if (!embedCheck.ok) {
      throw createError({ statusCode: 400, statusMessage: embedCheck.reason })
    }
    patch.external_embeds = embedCheck.embeds
  }

  if (Object.keys(patch).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'No valid fields to update.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const { data, error } = await supabase
    .from('posts')
    .update(patch)
    .eq('id', id)
    .eq('owner_id', admin.userId)
    .select('*')
    .maybeSingle()

  if (error) {
    throw createError({
      statusCode: error.code === '23505' ? 409 : 500,
      statusMessage: error.code === '23505' ? 'Slug is already in use.' : error.message,
    })
  }
  if (!data) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found.' })
  }

  return { item: data }
})

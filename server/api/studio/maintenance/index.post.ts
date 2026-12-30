import { z } from 'zod'
import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

const createMaintenanceSchema = z.object({
  project_name: z.string().trim().min(1).max(160),
  project_slug: z.string().trim().min(1).max(160).optional(),
  domain: z.enum(['engineering', 'programmer', 'personal', 'general']).default('programmer'),
  status: z.enum(['active', 'frozen', 'planned', 'completed']).default('active'),
  current_phase: z.string().trim().max(240).optional().nullable(),
  next_milestone: z.string().trim().max(500).optional().nullable(),
  blocker_notes: z.string().trim().max(2000).optional().nullable(),
  repo_url: z.string().trim().url().refine((u) => u.startsWith('https://'), {
    message: 'Repository URL must use HTTPS.',
  }).optional().nullable().or(z.literal('')),
  target_review_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  priority: z.coerce.number().int().min(1).max(5).default(3),
})

function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140) || `project-${Date.now()}`
}

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const body = await readBody(event)
  const parsed = createMaintenanceSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid maintenance item payload.',
    })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const projectSlug = normalizeSlug(parsed.data.project_slug || parsed.data.project_name)

  const { data, error } = await supabase
    .from('maintenance_items')
    .insert({
      owner_id: admin.userId,
      project_name: parsed.data.project_name,
      project_slug: projectSlug,
      domain: parsed.data.domain,
      status: parsed.data.status,
      current_phase: parsed.data.current_phase || null,
      next_milestone: parsed.data.next_milestone || null,
      blocker_notes: parsed.data.blocker_notes || null,
      repo_url: parsed.data.repo_url || null,
      target_review_date: parsed.data.target_review_date || null,
      priority: parsed.data.priority,
    })
    .select('*')
    .single()

  if (error) {
    throw createError({
      statusCode: error.code === '23505' ? 409 : 500,
      statusMessage: error.code === '23505' ? 'A project with that slug already exists.' : error.message,
    })
  }

  setResponseStatus(event, 201)
  return { item: data }
})

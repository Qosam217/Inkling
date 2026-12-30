import { z } from 'zod'
import { clearStudioSessionCookies, setStudioSessionCookies, verifyAdminSession } from '../../utils/auth'
import { createSupabaseAnonClient } from '../../utils/supabase'

const loginBodySchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
})

export default defineEventHandler(async (event) => {
  setHeader(event, 'X-Robots-Tag', 'noindex, nofollow, noarchive')
  setHeader(event, 'Cache-Control', 'no-store')

  const rawBody = await readBody(event)
  const parsed = loginBodySchema.safeParse(rawBody)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid email or password format.',
    })
  }

  const email = parsed.data.email.toLowerCase()
  const config = useRuntimeConfig(event)
  const configuredAdminEmail = String(config.adminEmail || process.env.ADMIN_EMAIL || '').trim().toLowerCase()

  if (configuredAdminEmail && email !== configuredAdminEmail) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid credentials.',
    })
  }

  const supabase = createSupabaseAnonClient(event)
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  })

  if (error || !data.session?.access_token || !data.session?.refresh_token) {
    clearStudioSessionCookies(event)
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid credentials.',
    })
  }

  const verifiedAdmin = await verifyAdminSession(data.session.access_token, event)
  if (!verifiedAdmin) {
    await supabase.auth.signOut().catch(() => {})
    clearStudioSessionCookies(event)
    throw createError({
      statusCode: 403,
      statusMessage: 'Account is not authorized for Studio access.',
    })
  }

  setStudioSessionCookies(
    event,
    data.session.access_token,
    data.session.refresh_token,
    data.session.expires_in,
  )

  return {
    ok: true,
    admin: {
      email: verifiedAdmin.email,
      displayName: verifiedAdmin.displayName,
    },
  }
})

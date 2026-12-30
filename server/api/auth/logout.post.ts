import { ACCESS_TOKEN_COOKIE, clearStudioSessionCookies } from '../../utils/auth'
import { createSupabaseUserClient } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  setHeader(event, 'X-Robots-Tag', 'noindex, nofollow, noarchive')
  setHeader(event, 'Cache-Control', 'no-store')

  const accessToken = getCookie(event, ACCESS_TOKEN_COOKIE)
  if (accessToken) {
    try {
      const client = createSupabaseUserClient(accessToken, event)
      await client.auth.signOut()
    } catch {
      // Clear local cookies even if remote sign-out fails or env is unconfigured
    }
  }

  clearStudioSessionCookies(event)
  return { ok: true }
})

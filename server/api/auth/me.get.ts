import { resolveStudioAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  setHeader(event, 'X-Robots-Tag', 'noindex, nofollow, noarchive')
  setHeader(event, 'Cache-Control', 'no-store')

  const admin = await resolveStudioAdmin(event)
  if (!admin) {
    return {
      authenticated: false,
      admin: null,
    }
  }

  return {
    authenticated: true,
    admin: {
      email: admin.email,
      displayName: admin.displayName,
    },
  }
})

import { resolveStudioAdmin } from '../utils/auth'

function isPrivatePath(pathname: string) {
  return (
    pathname === '/login'
    || pathname === '/studio'
    || pathname.startsWith('/studio/')
    || pathname.startsWith('/api/auth')
    || pathname.startsWith('/api/studio')
  )
}

export default defineEventHandler(async (event) => {
  const pathname = getRequestURL(event).pathname

  if (isPrivatePath(pathname)) {
    setHeader(event, 'X-Robots-Tag', 'noindex, nofollow, noarchive')
    setHeader(event, 'Cache-Control', 'no-store')
  }

  const isStudioApi = pathname === '/api/studio' || pathname.startsWith('/api/studio/')
  const isStudioPage = pathname === '/studio' || pathname.startsWith('/studio/')

  if (!isStudioApi && !isStudioPage) {
    return
  }

  const admin = await resolveStudioAdmin(event)
  if (!admin) {
    if (isStudioApi) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
      })
    }
    return sendRedirect(event, '/login', 302)
  }

  event.context.studioAdmin = admin
})

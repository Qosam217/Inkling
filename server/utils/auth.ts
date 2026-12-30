import type { H3Event } from 'h3'
import { createSupabaseAnonClient, createSupabaseUserClient } from './supabase'

export const ACCESS_TOKEN_COOKIE = 'inkling_studio_at'
export const REFRESH_TOKEN_COOKIE = 'inkling_studio_rt'

export interface StudioAdminSession {
  userId: string
  email: string
  displayName: string | null
  accessToken: string
}

function isSecureRequest(event: H3Event): boolean {
  if (process.env.VERCEL === '1') return true
  try {
    return getRequestProtocol(event, { xForwardedProto: true }) === 'https'
  } catch {
    return process.env.NODE_ENV === 'production'
  }
}

function cookieBaseOptions(event: H3Event, maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isSecureRequest(event),
    path: '/',
    maxAge,
  }
}

export function setStudioSessionCookies(
  event: H3Event,
  accessToken: string,
  refreshToken: string,
  expiresInSeconds?: number,
) {
  const accessTtl = typeof expiresInSeconds === 'number' && expiresInSeconds > 0
    ? Math.min(expiresInSeconds, 60 * 60)
    : 60 * 60
  setCookie(event, ACCESS_TOKEN_COOKIE, accessToken, cookieBaseOptions(event, accessTtl))
  setCookie(event, REFRESH_TOKEN_COOKIE, refreshToken, cookieBaseOptions(event, 60 * 60 * 24 * 7))
}

export function clearStudioSessionCookies(event: H3Event) {
  deleteCookie(event, ACCESS_TOKEN_COOKIE, { path: '/' })
  deleteCookie(event, REFRESH_TOKEN_COOKIE, { path: '/' })
}

export function isAllowedAdminEmail(email: string | undefined | null, event?: H3Event): boolean {
  if (!email) return false
  const config = event ? useRuntimeConfig(event) : useRuntimeConfig()
  const configured = String(config.adminEmail || process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  if (!configured) return false
  return email.trim().toLowerCase() === configured
}

export async function verifyAdminSession(
  accessToken: string,
  event?: H3Event,
): Promise<StudioAdminSession | null> {
  if (!accessToken) return null
  try {
    const userClient = createSupabaseUserClient(accessToken, event)
    const { data: userData, error: userErr } = await userClient.auth.getUser(accessToken)
    if (userErr || !userData?.user?.id || !userData.user.email) {
      console.warn('[studio-auth] getUser failed:', userErr?.message || 'missing user id/email')
      return null
    }

    const email = userData.user.email.trim().toLowerCase()
    const config = event ? useRuntimeConfig(event) : useRuntimeConfig()
    const configuredAdminEmail = String(config.adminEmail || process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    if (configuredAdminEmail && email !== configuredAdminEmail) {
      console.warn('[studio-auth] ADMIN_EMAIL mismatch for signed-in user')
      return null
    }

    const { data: adminProfile, error: profileErr } = await userClient
      .from('admin_profiles')
      .select('user_id, email, display_name')
      .eq('user_id', userData.user.id)
      .maybeSingle()

    if (profileErr) {
      console.warn('[studio-auth] admin_profiles query failed:', profileErr.code || 'unknown', profileErr.message)
      return null
    }

    if (!adminProfile) {
      console.warn('[studio-auth] admin_profiles row not found for user_id (check seed UUID/email & RLS)')
      return null
    }

    if (String(adminProfile.email || '').trim().toLowerCase() !== email) {
      console.warn('[studio-auth] admin_profiles email mismatch with auth.users email')
      return null
    }

    return {
      userId: userData.user.id,
      email,
      displayName: adminProfile.display_name ?? null,
      accessToken,
    }
  } catch (err) {
    console.warn('[studio-auth] verifyAdminSession exception:', err instanceof Error ? err.message : String(err))
    return null
  }
}

export async function resolveStudioAdmin(event: H3Event): Promise<StudioAdminSession | null> {
  const accessToken = getCookie(event, ACCESS_TOKEN_COOKIE) || ''
  if (accessToken) {
    const verified = await verifyAdminSession(accessToken, event)
    if (verified) return verified
  }

  const refreshToken = getCookie(event, REFRESH_TOKEN_COOKIE) || ''
  if (!refreshToken) return null

  try {
    const anon = createSupabaseAnonClient(event)
    const { data, error } = await anon.auth.refreshSession({ refresh_token: refreshToken })
    if (error || !data.session?.access_token || !data.session?.refresh_token) {
      clearStudioSessionCookies(event)
      return null
    }

    const verified = await verifyAdminSession(data.session.access_token, event)
    if (!verified) {
      clearStudioSessionCookies(event)
      return null
    }

    setStudioSessionCookies(
      event,
      data.session.access_token,
      data.session.refresh_token,
      data.session.expires_in,
    )
    return verified
  } catch {
    return null
  }
}

export async function requireStudioAdmin(event: H3Event): Promise<StudioAdminSession> {
  const existing = event.context.studioAdmin as StudioAdminSession | undefined
  if (existing?.userId && existing?.accessToken) {
    return existing
  }

  const resolved = await resolveStudioAdmin(event)
  if (!resolved) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
    })
  }

  event.context.studioAdmin = resolved
  return resolved
}

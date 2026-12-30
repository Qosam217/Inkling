import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { H3Event } from 'h3'

export function getSupabaseConfig(event?: H3Event) {
  const config = event ? useRuntimeConfig(event) : useRuntimeConfig()
  const supabaseUrl = String(config.supabaseUrl || '').trim()
  const supabaseAnonKey = String(config.supabaseAnonKey || '').trim()
  const supabaseServiceRoleKey = String(config.supabaseServiceRoleKey || '').trim()

  if (!supabaseUrl || !supabaseAnonKey) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Supabase is not configured in server environment variables.',
    })
  }

  return { supabaseUrl, supabaseAnonKey, supabaseServiceRoleKey }
}

export function createSupabaseAnonClient(event?: H3Event): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig(event)
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

export function createSupabaseUserClient(accessToken: string, event?: H3Event): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig(event)
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

export function createSupabaseServiceClient(event?: H3Event): SupabaseClient {
  const { supabaseUrl, supabaseServiceRoleKey } = getSupabaseConfig(event)
  if (!supabaseServiceRoleKey) {
    throw createError({
      statusCode: 503,
      statusMessage: 'SUPABASE_SERVICE_ROLE_KEY is not configured.',
    })
  }
  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

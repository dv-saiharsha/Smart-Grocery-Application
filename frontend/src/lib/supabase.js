import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy frontend/.env.example to .env and fill both in.'
  )
}

// Vite HMR re-executes modules, which would otherwise leave several GoTrue
// clients fighting over the same auth token in localStorage. Stashing the
// instance on globalThis keeps exactly one client per page.
const globalRef = globalThis
export const supabase =
  globalRef.__smartgrocerSupabase ??
  (globalRef.__smartgrocerSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storageKey: 'smartgrocer-auth',
    },
  }))

export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  return user
}

export const getSession = async () => {
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) throw error
  return session
}

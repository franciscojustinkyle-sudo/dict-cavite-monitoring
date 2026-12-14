import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export async function fetchProfile(userId) {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, email, role, active')
    .eq('id', userId)
    .single()

  if (error) {
    throw new Error(`Could not load your Supabase profile: ${error.message}`)
  }

  return {
    id: data.id,
    username: data.username,
    name: data.full_name,
    email: data.email,
    role: data.role || 'user',
    active: data.active !== false,
  }
}

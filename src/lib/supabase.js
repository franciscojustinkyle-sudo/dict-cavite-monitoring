import {createClient} from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

  export const fromDbProject = (row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    municipalityId: row.municipality_id,
    status: row.status,
    progress: Number(row.progress) || 0,
    budget: Number(row.budget) || 0,
    spent: Number(row.spent) || 0,
    start: row.start_date || '',
    end: row.end_date || '',
    lead: row.lead || '',
    notes: row.notes || '',
    location: row.location || '',
    description: row.description || row.notes || '',
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  })

  export const toDbProject = (p) => ({
     id: p.id,
  name: p.name,
  category: p.category,
  municipality_id: p.municipalityId,
  status: p.status,
  progress: Number(p.progress) || 0,
  budget: Number(p.budget) || 0,
  spent: Number(p.spent) || 0,
  start_date: p.start || null,
  end_date: p.end || null,
  lead: p.lead || '',
  notes: p.notes || '',
  location: p.location || '',
  description: p.description || p.notes || '',
  latitude: p.latitude != null ? Number(p.latitude) : null,
  longitude: p.longitude != null ? Number(p.longitude) : null,
  updated_at: new Date().toISOString(),
})
 
export async function fetchProjects() {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('id', { ascending: true })
  if (error) throw error
  return data.map(fromDbProject)
}
 
export async function upsertProject(project) {
  if (!supabase) return project
  const { data, error } = await supabase
    .from('projects')
    .upsert(toDbProject(project), { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return fromDbProject(data)
}
 
export async function removeProject(id) {
  if (!supabase) return
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) throw error
}

export async function fetchMapRecords() {
  if (!supabase) return { infrastructure: [], activities: [], errors: [] }

  const [infrastructureResult, activitiesResult] = await Promise.all([
    supabase.from('infrastructure').select('*'),
    supabase.from('activities').select('*'),
  ])

  const errors = [
    infrastructureResult.error && `Infrastructure: ${infrastructureResult.error.message}`,
    activitiesResult.error && `Activities: ${activitiesResult.error.message}`,
  ].filter(Boolean)

  return {
    infrastructure: infrastructureResult.error ? [] : (infrastructureResult.data || []).map((row) => ({
      id: row.id,
      name: row.name || row.infrastructure_name || '',
      type: row.type || row.infrastructure_type || '',
      description: row.description || '',
      address: row.address || row.location || '',
      status: row.status || '',
      latitude: row.latitude != null ? Number(row.latitude) : null,
      longitude: row.longitude != null ? Number(row.longitude) : null,
      createdAt: row.created_at || null,
      updatedAt: row.updated_at || null,
    })),
    activities: activitiesResult.error ? [] : (activitiesResult.data || []).map((row) => ({
      id: row.id,
      name: row.name || row.activity_name || '',
      type: row.type || row.activity_type || '',
      venue: row.venue || row.location || '',
      description: row.description || '',
      status: row.status || '',
      latitude: row.latitude != null ? Number(row.latitude) : null,
      longitude: row.longitude != null ? Number(row.longitude) : null,
      createdAt: row.created_at || null,
      updatedAt: row.updated_at || null,
    })),
    errors,
  }
}
 
export async function fetchUsers() {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('app_users')
    .select('*')
    .order('id', { ascending: true })
  if (error) throw error
  return data
}
 
export async function upsertUser(user) {
  if (!supabase) return user
  const payload = {
    id: user.id,
    username: user.username || user.email?.split('@')[0] || user.id,
    password: user.password || 'password123',
    name: user.name,
    email: user.email || null,
    role: user.role || 'user',
    office: user.office || '',
    active: user.active !== false,
  }
  const { data, error } = await supabase
    .from('app_users')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return data
}
 
export async function removeUser(id) {
  if (!supabase) return
  const { error } = await supabase.from('app_users').delete().eq('id', id)
  if (error) throw error
}
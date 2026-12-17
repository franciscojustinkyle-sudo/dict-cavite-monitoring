import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const normalizedSupabaseUrl = supabaseUrl?.replace(/\/+$/, "");

export const supabaseConfigurationError =
  !supabaseUrl || !supabaseAnonKey
    ? "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY."
    : (() => {
        try {
          const url = new URL(normalizedSupabaseUrl);
          const isLocalHttp =
            url.protocol === "http:" &&
            ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
          return url.protocol === "https:" || isLocalHttp
            ? ""
            : "VITE_SUPABASE_URL must use HTTPS (HTTP is allowed for local Supabase development).";
        } catch {
          return "VITE_SUPABASE_URL must be a valid URL.";
        }
      })();

export const supabase = !supabaseConfigurationError
  ? createClient(normalizedSupabaseUrl, supabaseAnonKey)
  : null;

function requireSupabase() {
  if (!supabase) throw new Error(supabaseConfigurationError);
  return supabase;
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function fromDbProject(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    municipalityId: row.municipality_id,
    status: row.status,
    progress: Number(row.progress) || 0,
    budget: Number(row.budget) || 0,
    spent: Number(row.spent) || 0,
    start: row.start_date || "",
    end: row.end_date || "",
    lead: row.lead || "",
    notes: row.notes || "",
    location: row.location || "",
    description: row.description || row.notes || "",
    latitude: numberOrNull(row.latitude),
    longitude: numberOrNull(row.longitude),
    updatedAt: row.updated_at || "",
  };
}

export function toDbProject(project) {
  return {
    id: String(project.id),
    name: project.name,
    category: project.category,
    municipality_id: project.municipalityId || null,
    status: project.status,
    progress: Number(project.progress) || 0,
    budget: Number(project.budget) || 0,
    spent: Number(project.spent) || 0,
    start_date: project.start || null,
    end_date: project.end || null,
    lead: project.lead || "",
    notes: project.notes || "",
    location: project.location || "",
    description: project.description || project.notes || "",
    latitude: numberOrNull(project.latitude),
    longitude: numberOrNull(project.longitude),
    updated_at: new Date().toISOString(),
  };
}

export async function fetchProjects() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("projects")
    .select("*")
    .order("id", { ascending: true });
  if (error)
    throw new Error(`Could not fetch projects from Supabase: ${error.message}`);
  return (data || []).map(fromDbProject);
}

export async function upsertProject(project) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("projects")
    .upsert(toDbProject(project), { onConflict: "id" })
    .select()
    .single();
  if (error)
    throw new Error(
      `Could not save project ${project.id} to Supabase: ${error.message}`,
    );
  return fromDbProject(data);
}

export async function removeProject(id) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("projects")
    .delete()
    .eq("id", id)
    .select("id");
  if (error)
    throw new Error(
      `Could not delete project ${id} from Supabase: ${error.message}`,
    );
  if (!data?.length)
    throw new Error(`Project ${id} was not found in Supabase.`);
}

export async function fetchAppUsers() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("app_users")
    .select("id, username, name, email, role, office, active")
    .order("username", { ascending: true });
  if (error)
    throw new Error(`Could not fetch users from Supabase: ${error.message}`);
  return data || [];
}

export async function upsertAppUser(user) {
  const client = requireSupabase();
  const payload = {
    id: String(user.id),
    username: user.username,
    name: user.name,
    email: user.email || null,
    role: user.role || "user",
    office: user.office || "",
    active: user.active !== false,
  };
  if (user.password) payload.password = user.password;

  const { data, error } = await client
    .from("app_users")
    .upsert(payload, { onConflict: "id" })
    .select("id, username, name, email, role, office, active")
    .single();
  if (error)
    throw new Error(
      `Could not save user ${user.username} to Supabase: ${error.message}`,
    );
  return {
    ...data,
    password: user.password || "",
  };
}

export async function removeAppUser(id) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("app_users")
    .delete()
    .eq("id", String(id))
    .select("id");
  if (error)
    throw new Error(
      `Could not delete user ${id} from Supabase: ${error.message}`,
    );
  if (!data?.length)
    throw new Error(`User ${id} was not found in Supabase app_users.`);
}

export async function fetchMapRecords() {
  const client = requireSupabase();
  const [infrastructureResult, activitiesResult] = await Promise.allSettled([
    client.from("infrastructure").select("*").order("id", { ascending: true }),
    client.from("activities").select("*").order("id", { ascending: true }),
  ]);
  const errors = [];
  if (infrastructureResult.status === "rejected") {
    errors.push(`Infrastructure: ${infrastructureResult.reason.message}`);
  } else if (infrastructureResult.value.error) {
    errors.push(`Infrastructure: ${infrastructureResult.value.error.message}`);
  }
  if (activitiesResult.status === "rejected") {
    errors.push(`Activities: ${activitiesResult.reason.message}`);
  } else if (activitiesResult.value.error) {
    errors.push(`Activities: ${activitiesResult.value.error.message}`);
  }

  return {
    infrastructure:
      infrastructureResult.status === "fulfilled" &&
      !infrastructureResult.value.error
        ? (infrastructureResult.value.data || []).map((row) => ({
            id: row.id,
            name: row.name || row.infrastructure_name || "",
            type: row.type || row.infrastructure_type || "",
            description: row.description || "",
            address: row.address || row.location || "",
            status: row.status || "",
            latitude: numberOrNull(row.latitude),
            longitude: numberOrNull(row.longitude),
          }))
        : [],
    activities:
      activitiesResult.status === "fulfilled" && !activitiesResult.value.error
        ? (activitiesResult.value.data || []).map((row) => ({
            id: row.id,
            name: row.name || row.activity_name || "",
            type: row.type || row.activity_type || "",
            description: row.description || "",
            venue: row.venue || row.location || "",
            status: row.status || "",
            latitude: numberOrNull(row.latitude),
            longitude: numberOrNull(row.longitude),
          }))
        : [],
    errors,
  };
}

export async function fetchProfile(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("profiles")
    .select("id, username, full_name, email, role, active")
    .eq("id", userId)
    .single();

  if (error) {
    throw new Error(`Could not load your Supabase profile: ${error.message}`);
  }

  return {
    id: data.id,
    username: data.username,
    name: data.full_name,
    email: data.email,
    role: data.role || "user",
    active: data.active !== false,
  };
}

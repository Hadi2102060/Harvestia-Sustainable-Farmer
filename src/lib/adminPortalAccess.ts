import { supabase } from '@/integrations/supabase/client'

export type AdminPortalRole = 'admin' | 'moderator'

export async function getAdminPortalRole(): Promise<AdminPortalRole | null> {
  const { data, error } = await supabase.rpc('get_admin_portal_role')
  if (error) throw new Error(error.message)
  return data === 'admin' || data === 'moderator' ? data : null
}

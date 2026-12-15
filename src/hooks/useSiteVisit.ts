import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '@/integrations/supabase/client'

const VISITOR_STORAGE_KEY = 'harvestia.visitor-id'

function getVisitorId() {
  let visitorId = window.localStorage.getItem(VISITOR_STORAGE_KEY)
  if (!visitorId) {
    visitorId = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    window.localStorage.setItem(VISITOR_STORAGE_KEY, visitorId)
  }
  return visitorId
}

export function useSiteVisit() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (pathname.startsWith('/admin')) return
    let cancelled = false
    void supabase.from('site_visits').insert({ visitor_id: getVisitorId(), path: pathname })
      .then(({ error }) => {
        if (error && !cancelled) console.warn('Could not record site visit', error.message)
      })
    return () => { cancelled = true }
  }, [pathname])
}

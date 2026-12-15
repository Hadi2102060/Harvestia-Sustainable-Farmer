#!/usr/bin/env node
import { loadEnv } from 'vite'

const fileEnv = loadEnv('development', process.cwd(), '')
const env = { ...fileEnv, ...process.env }

async function main() {
  const url = env.VITE_SUPABASE_URL || (env.VITE_SUPABASE_PROJECT_ID ? `https://${env.VITE_SUPABASE_PROJECT_ID}.supabase.co` : '')
  const anon = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !anon) {
    throw new Error('Missing VITE_SUPABASE_URL/PROJECT_ID or VITE_SUPABASE_ANON_KEY/PUBLISHABLE_KEY')
  }

  const response = await fetch(`${url}/functions/v1/nasa-data`, {
    method: 'GET',
    headers: { apikey: anon, Authorization: `Bearer ${anon}` },
  })
  const responseText = await response.text()
  let body
  try { body = JSON.parse(responseText) } catch { body = responseText }
  console.log('nasa-data health check ->', { status: response.status, body })
  if (!response.ok) throw new Error(`nasa-data returned HTTP ${response.status}`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')

test('Supabase schema protects user-owned data with RLS', async () => {
  const sql = await read('../../supabase/migrations/202612270001_initial.sql')
  for (const table of ['profiles','snapshots','media','lineups','lineup_media','lineup_likes','lineup_reports']) {
    assert.match(sql, new RegExp('alter table public\\.' + table + ' enable row level security', 'i'), table + ' must enable RLS')
  }
  assert.match(sql, /auth\.uid\(\)\s*=\s*user_id/i)
  assert.match(sql, /auth\.uid\(\)\s*=\s*owner_id/i)
})

test('snapshot writes use revision conflict protection', async () => {
  const sql = await read('../../supabase/migrations/202612270001_initial.sql')
  const client = await read('../src/supabase.js')
  assert.match(sql, /function public\.save_snapshot/i)
  assert.match(sql, /current_revision <> p_expected_revision/i)
  assert.match(client, /\/rest\/v1\/rpc\/save_snapshot/)
  assert.doesNotMatch(client, /on_conflict=user_id/)
})

test('Supabase browser client never contains a service-role credential', async () => {
  const client = await read('../src/supabase.js')
  assert.match(client, /VITE_SUPABASE_PUBLISHABLE_KEY/)
  assert.doesNotMatch(client, /service_role|sb_secret_/i)
})

import express, { Request, Response } from 'express';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const app = express();
app.use(express.json({ limit: '1mb' }));

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false }
    })
  : null;

function requireSupabase(response: Response): NonNullable<typeof supabase> | null {
  if (supabase) return supabase;
  response.status(503).json({
    error: 'SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.'
  });
  return null;
}

app.get('/api/health', (_request: Request, response: Response) => {
  response.json({ ok: true });
});

app.get('/api/config', (_request: Request, response: Response) => {
  if (!supabaseUrl || !supabaseAnonKey) {
    response.status(503).json({
      error: 'SUPABASE_URL dan SUPABASE_ANON_KEY belum dikonfigurasi.'
    });
    return;
  }
  response.json({ url: supabaseUrl, anonKey: supabaseAnonKey });
});

async function getAuthenticatedUserId(request: Request, response: Response): Promise<string | null> {
  const client = requireSupabase(response);
  if (!client) return null;
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) {
    response.status(401).json({ error: 'Login diperlukan.' });
    return null;
  }
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) {
    response.status(401).json({ error: 'Sesi tidak valid atau kedaluwarsa.' });
    return null;
  }
  return data.user.id;
}

app.get('/api/state', async (request: Request, response: Response) => {
  const client = requireSupabase(response);
  if (!client) return;
  const userId = await getAuthenticatedUserId(request, response);
  if (!userId) return;

  const { data, error } = await client
    .from('app_state')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    response.status(500).json({ error: error.message });
    return;
  }

  response.json(data?.data ?? {});
});

app.put('/api/state', async (request: Request, response: Response) => {
  const client = requireSupabase(response);
  if (!client) return;
  const userId = await getAuthenticatedUserId(request, response);
  if (!userId) return;

  if (!request.body || typeof request.body !== 'object' || Array.isArray(request.body)) {
    response.status(400).json({ error: 'Data state harus berupa object.' });
    return;
  }

  const { error } = await client
    .from('app_state')
    .upsert({ user_id: userId, data: request.body }, { onConflict: 'user_id' });

  if (error) {
    response.status(500).json({ error: error.message });
    return;
  }

  response.json({ ok: true });
});

const publicDir = path.resolve(process.cwd(), 'public');
app.use(express.static(publicDir));
app.use((_request: Request, response: Response) => {
  response.sendFile(path.join(publicDir, 'index.html'));
});

export default app;

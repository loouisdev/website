import { neon } from '@neondatabase/serverless';

const MAX_RECORDS_PER_REQUEST = 10;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('test18112026: DATABASE_URL is not configured');
    return res.status(503).json({
      ok: false,
      code: 'DATABASE_URL_MISSING',
      error: 'La variable DATABASE_URL est absente des variables d’environnement Vercel.'
    });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée.' });
  }

  try {
    const sql = neon(connectionString);

    if (req.method === 'GET') {
      const rows = await sql`SELECT COUNT(*)::bigint AS total FROM public.test18112026_events`;
      return res.status(200).json({ ok: true, total: Number(rows[0].total) });
    }

    const { runId, records } = req.body || {};
    if (typeof runId !== 'string' || !/^film-[a-z0-9]+$/.test(runId)) {
      return res.status(400).json({ ok: false, error: 'Identifiant de session invalide.' });
    }
    if (!Array.isArray(records) || records.length < 1 || records.length > MAX_RECORDS_PER_REQUEST) {
      return res.status(400).json({ ok: false, error: 'Lot invalide (1 à 10 événements).' });
    }

    const payload = JSON.stringify(records.map((item) => ({
      sequence: Number(item.sequence) || 0,
      source: 'test18112026',
      sample: 'synthetic-load',
      createdAt: String(item.createdAt || '')
    })));

    const inserted = await sql`
      INSERT INTO public.test18112026_events (run_id, payload)
      SELECT ${runId}, value FROM jsonb_array_elements(${payload}::jsonb)
      RETURNING id
    `;
    const totals = await sql`SELECT COUNT(*)::bigint AS total FROM public.test18112026_events`;
    return res.status(200).json({ ok: true, inserted: inserted.length, total: Number(totals[0].total) });
  } catch (error) {
    console.error('test18112026 API error:', error);
    return res.status(500).json({
      ok: false,
      code: 'NEON_QUERY_FAILED',
      error: 'Connexion ou requête Neon impossible. Vérifie DATABASE_URL et la table test18112026_events.'
    });
  }
}
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);
const MAX_RECORDS_PER_REQUEST = 50;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.DATABASE_URL) return res.status(500).json({ error: 'DATABASE_URL manquante dans les variables Vercel.' });
  try {
    if (req.method === 'GET') {
      const rows = await sql`SELECT COUNT(*)::bigint AS total FROM public.test18112026_events`;
      return res.status(200).json({ total: Number(rows[0].total) });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Méthode non autorisée.' });
    }
    const { runId, records } = req.body || {};
    if (typeof runId !== 'string' || !/^film-[a-z0-9]+$/.test(runId)) return res.status(400).json({ error: 'Identifiant de session invalide.' });
    if (!Array.isArray(records) || records.length < 1 || records.length > MAX_RECORDS_PER_REQUEST) return res.status(400).json({ error: 'Lot invalide (1 à 50 enregistrements).' });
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
    return res.status(200).json({ inserted: inserted.length, total: Number(totals[0].total) });
  } catch (error) {
    console.error('test18112026 API:', error);
    return res.status(500).json({ error: 'Écriture Neon impossible.' });
  }
}
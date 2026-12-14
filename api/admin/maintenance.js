import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { maintenance } = req.body;

  if (typeof maintenance !== 'boolean') {
    return res.status(400).json({ error: 'maintenance must be a boolean' });
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const { error } = await supabase
      .from('site_settings')
      .upsert({ id: 'maintenance', value: maintenance, updated_at: new Date().toISOString() }, { onConflict: 'id' });

    if (error) {
      console.error('Supabase update error:', error);
      return res.status(500).json({ error: 'Failed to update setting' });
    }

    return res.status(200).json({ ok: true, maintenance });
  } catch (err) {
    console.error('Toggle maintenance error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

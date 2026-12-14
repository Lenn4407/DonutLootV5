export default async function handler(req, res) {
  const { id } = req.query;

  if (!id) {
    return res.status(400).json({ error: 'Missing user ID' });
  }

  try {
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

    const { data } = await supabase
      .from('profiles')
      .select('avatar_url')
      .eq('id', id)
      .single();

    if (!data?.avatar_url) {
      return res.redirect('/assets/main/logo-mark.png');
    }

    const avatarRes = await fetch(data.avatar_url);
    if (!avatarRes.ok) {
      return res.redirect('/assets/main/logo-mark.png');
    }

    const buffer = await avatarRes.arrayBuffer();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(Buffer.from(buffer));
  } catch {
    res.redirect('/assets/main/logo-mark.png');
  }
}

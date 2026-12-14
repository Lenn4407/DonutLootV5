import { createClient } from '@supabase/supabase-js';
import cookie from 'cookie';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
const SITE_URL = process.env.SITE_URL || 'https://donutloot.xyz';

export default async function handler(req, res) {
  try {
    const { code, state } = req.query;

    if (!code) {
      return res.redirect(`${SITE_URL}?error=missing_code`);
    }

    const cookies = cookie.parse(req.headers.cookie || '');
    if (state !== cookies.__session_state) {
      return res.redirect(`${SITE_URL}?error=invalid_state`);
    }

    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: process.env.DISCORD_REDIRECT_URI,
      }),
    });

    if (!tokenRes.ok) {
      return res.redirect(`${SITE_URL}?error=token_exchange_failed`);
    }

    const { access_token } = await tokenRes.json();

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!userRes.ok) {
      return res.redirect(`${SITE_URL}?error=fetch_user_failed`);
    }

    const discordUser = await userRes.json();

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const isAnimated = discordUser.avatar && discordUser.avatar.startsWith('a_');
    const avatarExt = isAnimated ? 'gif' : 'png';
    const avatarUrl = discordUser.avatar
      ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.${avatarExt}?size=128`
      : null;

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: discordUser.id,
        username: discordUser.username,
        discriminator: discordUser.discriminator,
        avatar_url: avatarUrl,
        email: discordUser.email,
        level: 0,
        xp: 0,
        balance: 0,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });

    if (error) {
      console.error('Supabase upsert error:', error);
    }

    const sessionData = JSON.stringify({
      id: discordUser.id,
      username: discordUser.username,
      avatar: avatarUrl,
    });

    const encoded = Buffer.from(sessionData).toString('base64');
    const sessionCookie = `__session=${encoded}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`;
    const clearState = `__session_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

    res.setHeader('Set-Cookie', [sessionCookie, clearState]);
    res.redirect(SITE_URL);
  } catch (err) {
    console.error('Callback error:', err);
    res.redirect(`${SITE_URL}?error=server_error`);
  }
}

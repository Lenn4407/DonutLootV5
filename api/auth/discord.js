import crypto from 'crypto';

const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const DISCORD_REDIRECT_URI = process.env.DISCORD_REDIRECT_URI;

export default function handler(req, res) {
  const state = crypto.randomBytes(16).toString('hex');
  const cookie = `__session_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;
  res.setHeader('Set-Cookie', cookie);

  const params = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    redirect_uri: DISCORD_REDIRECT_URI,
    response_type: 'code',
    scope: 'identify email',
    state,
  });

  res.redirect(`https://discord.com/api/oauth2/authorize?${params.toString()}`);
}

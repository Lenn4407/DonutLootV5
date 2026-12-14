export default function handler(req, res) {
  const SITE_URL = process.env.SITE_URL || 'https://donutloot.xyz';
  const clearCookie = `__session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  res.setHeader('Set-Cookie', clearCookie);
  res.redirect(SITE_URL);
}

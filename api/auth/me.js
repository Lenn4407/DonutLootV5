import cookie from 'cookie';

export default function handler(req, res) {
  const cookies = cookie.parse(req.headers.cookie || '');
  const session = cookies.__session;

  if (!session) {
    return res.status(200).json({ user: null });
  }

  try {
    const decoded = Buffer.from(session, 'base64').toString('utf-8');
    const user = JSON.parse(decoded);
    return res.status(200).json({ user });
  } catch {
    return res.status(200).json({ user: null });
  }
}

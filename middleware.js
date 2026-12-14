import { rewrite, ipAddress } from '@vercel/functions';

export const config = {
  matcher: [
    '/((?!api/|assets/|maintenance\\.html|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|css|js|webp|woff2?)$).*)',
  ],
};

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const BYPASS_TOKEN = process.env.MAINTENANCE_BYPASS_TOKEN;
const ALLOWED_IPS = (process.env.ALLOWED_IPS || '')
  .split(',')
  .map((ip) => ip.trim())
  .filter(Boolean);

export default async function middleware(request) {
  try {
    const url = new URL(request.url);
    const cookieHeader = request.headers.get('cookie') || '';

    const requestIp = ipAddress(request);
    if (requestIp && ALLOWED_IPS.includes(requestIp)) {
      return;
    }

    if (BYPASS_TOKEN && url.searchParams.get('bypass') === BYPASS_TOKEN) {
      url.searchParams.delete('bypass');
      const resp = new Response(null, { status: 302, headers: { Location: url.toString() } });
      resp.headers.append(
        'Set-Cookie',
        `__bypass_maintenance=${BYPASS_TOKEN}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`
      );
      return resp;
    }

    if (BYPASS_TOKEN && cookieHeader.includes(`__bypass_maintenance=${BYPASS_TOKEN}`)) {
      return;
    }

    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/site_settings?id=eq.maintenance&select=value`,
        {
          headers: {
            apikey: SUPABASE_SERVICE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          },
        }
      );

      if (res.ok) {
        const rows = await res.json();
        const isMaintenance = rows?.[0]?.value === true;

        if (isMaintenance) {
          return rewrite(new URL('/maintenance.html', request.url));
        }
      }
    }
  } catch (err) {
    console.error('Middleware error:', err);
  }
}

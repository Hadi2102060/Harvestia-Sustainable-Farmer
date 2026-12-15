declare const Deno: {
  env: { get: (name: string) => string | undefined };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();

export function formatRateLimitSubject(digest: Uint8Array): string {
  if (digest.length < 16) {
    throw new RangeError('Rate-limit subject digest must contain at least 16 bytes');
  }

  const bytes = digest.slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const compact = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}-${compact.slice(16, 20)}-${compact.slice(20)}`;
}

function authenticatedUserId(req: Request): string | null {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const payload = token?.split('.')[1];
  if (!payload) return null;

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as {
      role?: unknown;
      sub?: unknown;
    };
    return claims.role === 'authenticated' &&
      typeof claims.sub === 'string' &&
      UUID_PATTERN.test(claims.sub)
      ? claims.sub
      : null;
  } catch {
    return null;
  }
}

export async function requestSubject(req: Request, serviceRoleKey: string): Promise<string> {
  const userId = authenticatedUserId(req);
  if (userId) return userId;

  const forwardedFor = req.headers.get('x-forwarded-for');
  const ipAddress = req.headers.get('cf-connecting-ip') ||
    forwardedFor?.split(',').pop()?.trim() ||
    'unidentified-client';
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(serviceRoleKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(ipAddress)),
  );
  return formatRateLimitSubject(digest);
}

export async function enforceRateLimit(
  req: Request,
  resource: string,
  limit: number,
  windowMinutes: number,
): Promise<boolean> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Rate-limit service is not configured');
  }

  const subject = await requestSubject(req, serviceRoleKey);
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/upsert_rate`, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      resource,
      window_minutes: windowMinutes,
      p_user: subject,
    }),
  });
  if (!response.ok) {
    throw new Error(`Rate-limit service returned ${response.status}`);
  }

  const count: unknown = await response.json();
  if (typeof count !== 'number' || !Number.isFinite(count)) {
    throw new Error('Rate-limit service returned an invalid counter');
  }
  return count > limit;
}

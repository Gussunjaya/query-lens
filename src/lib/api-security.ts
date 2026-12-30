export const MAX_API_BODY_BYTES = 50 * 1024;

export interface BoundedJsonResult {
  ok: true;
  data: unknown;
}

export interface BoundedJsonError {
  ok: false;
  status: 400 | 413;
  error: 'INVALID_JSON' | 'PAYLOAD_TOO_LARGE';
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const first = forwardedFor.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

/**
 * Extracts optional BYOK Gemini API key from request header without logging it.
 */
export function extractByokKey(request: Request): string | null {
  const raw = request.headers.get('x-gemini-api-key');
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length < 10 || trimmed.length > 256) return null;
  return trimmed;
}

function normalizeHost(hostHeader: string | null): string | null {
  if (!hostHeader) return null;
  return hostHeader.split(',')[0]?.trim().toLowerCase() ?? null;
}

function extractOriginHost(urlString: string | null): string | null {
  if (!urlString) return null;
  try {
    return new URL(urlString).host.toLowerCase();
  } catch {
    return null;
  }
}

export function enforceSameOrigin(request: Request): boolean {
  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');
  const requestHost = normalizeHost(
    request.headers.get('x-forwarded-host') ?? request.headers.get('host'),
  );
  const allowedOriginEnv = process.env.ALLOWED_ORIGIN?.trim();
  const allowedHostEnv = allowedOriginEnv ? extractOriginHost(allowedOriginEnv) : null;

  const candidateHost = extractOriginHost(originHeader) ?? extractOriginHost(refererHeader);

  if (candidateHost) {
    if (requestHost && candidateHost === requestHost) return true;
    if (allowedHostEnv && candidateHost === allowedHostEnv) return true;
    return false;
  }

  // In production, require Origin or Referer on API POST routes to prevent cross-site abuse
  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  return true;
}

export async function readBoundedJson(
  request: Request,
  maxBytes = MAX_API_BODY_BYTES,
): Promise<BoundedJsonResult | BoundedJsonError> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, status: 413, error: 'PAYLOAD_TOO_LARGE' };
    }
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'INVALID_JSON' };
  }

  const byteLength = new TextEncoder().encode(text).byteLength;
  if (byteLength > maxBytes) {
    return { ok: false, status: 413, error: 'PAYLOAD_TOO_LARGE' };
  }

  try {
    const data: unknown = JSON.parse(text);
    return { ok: true, data };
  } catch {
    return { ok: false, status: 400, error: 'INVALID_JSON' };
  }
}

export interface CspOptions {
  nonce?: string;
  isDev: boolean;
}

export function buildCspHeader({ nonce, isDev }: CspOptions): string {
  const scriptDirectives = ["'self'", "'wasm-unsafe-eval'"];
  if (nonce) {
    scriptDirectives.push(`'nonce-${nonce}'`);
  }
  if (isDev) {
    scriptDirectives.push("'unsafe-eval'");
  }

  return [
    "default-src 'self'",
    `script-src ${scriptDirectives.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export const STATIC_SECURITY_HEADERS: Array<{ key: string; value: string }> = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

import { describe, expect, it } from 'vitest';
import {
  enforceSameOrigin,
  extractByokKey,
  MAX_API_BODY_BYTES,
  readBoundedJson,
} from '@/lib/api-security';

describe('api-security', () => {
  it('enforces 50 KB JSON body cap', async () => {
    const smallReq = new Request('http://localhost:3000/api/ai/plan', {
      method: 'POST',
      body: JSON.stringify({ hello: 'world' }),
      headers: { 'content-type': 'application/json' },
    });
    const okRes = await readBoundedJson(smallReq);
    expect(okRes.ok).toBe(true);

    const bigBody = JSON.stringify({ pad: 'x'.repeat(MAX_API_BODY_BYTES + 100) });
    const bigReq = new Request('http://localhost:3000/api/ai/plan', {
      method: 'POST',
      body: bigBody,
      headers: { 'content-type': 'application/json' },
    });
    const errRes = await readBoundedJson(bigReq);
    expect(errRes.ok).toBe(false);
    if (!errRes.ok) {
      expect(errRes.status).toBe(413);
      expect(errRes.error).toBe('PAYLOAD_TOO_LARGE');
    }
  });

  it('allows matching Origin and rejects cross-origin requests', () => {
    const same = new Request('https://querylens.app/api/ai/plan', {
      method: 'POST',
      headers: {
        host: 'querylens.app',
        origin: 'https://querylens.app',
      },
    });
    expect(enforceSameOrigin(same)).toBe(true);

    const cross = new Request('https://querylens.app/api/ai/plan', {
      method: 'POST',
      headers: {
        host: 'querylens.app',
        origin: 'https://attacker.example',
      },
    });
    expect(enforceSameOrigin(cross)).toBe(false);
  });

  it('extracts valid BYOK key and ignores short/empty values', () => {
    const valid = new Request('http://localhost:3000/api/ai/plan', {
      headers: { 'x-gemini-api-key': 'AIzaSyFakeTestKey12345' },
    });
    expect(extractByokKey(valid)).toBe('AIzaSyFakeTestKey12345');

    const tooShort = new Request('http://localhost:3000/api/ai/plan', {
      headers: { 'x-gemini-api-key': 'abc' },
    });
    expect(extractByokKey(tooShort)).toBeNull();
  });
});

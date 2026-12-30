import { NextResponse } from 'next/server';
import { InsightRequestSchema } from '@/features/ai-analyst/schemas';
import {
  enforceSameOrigin,
  extractByokKey,
  getClientIp,
  readBoundedJson,
} from '@/lib/api-security';
import { generateBusinessInsight, resolveApiKey } from '@/lib/gemini';
import { checkAiRateLimit } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<NextResponse> {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json(
      { error: 'FORBIDDEN_ORIGIN', message: 'Cross-origin API requests are not permitted.' },
      { status: 403 },
    );
  }

  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) {
    return NextResponse.json(
      {
        error: bodyResult.error,
        message:
          bodyResult.error === 'PAYLOAD_TOO_LARGE'
            ? 'Request payload exceeds the 50 KB limit.'
            : 'Invalid JSON request body.',
      },
      { status: bodyResult.status },
    );
  }

  const parsed = InsightRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid insight request payload.' },
      { status: 400 },
    );
  }

  const byokKey = extractByokKey(request);
  let quotaRemaining: number | null = null;

  if (!byokKey) {
    const ip = getClientIp(request);
    const rateLimit = await checkAiRateLimit(ip);
    quotaRemaining = rateLimit.remaining;
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: 'RATE_LIMITED',
          message: 'Daily free demo limit reached. Supply your own Gemini API key to continue.',
          quotaRemaining: 0,
        },
        { status: 429 },
      );
    }
  }

  const apiKey = await resolveApiKey(byokKey);
  if (!apiKey) {
    return NextResponse.json(
      {
        error: 'API_KEY_MISSING',
        message: 'No Gemini API key is configured. Supply your own key via BYOK to continue.',
      },
      { status: 503 },
    );
  }

  try {
    const result = await generateBusinessInsight(apiKey, parsed.data);
    return NextResponse.json({
      ...result,
      quotaRemaining,
    });
  } catch {
    return NextResponse.json(
      {
        error: 'UPSTREAM_ERROR',
        message: 'Unable to generate an insight summary right now.',
      },
      { status: 502 },
    );
  }
}

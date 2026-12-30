import { ImageResponse } from 'next/og';
import { BRAND } from '@/lib/brand';

export const runtime = 'edge';
export const alt = `${BRAND.name} — Talk-to-Your-Data AI BI Dashboard`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          color: '#f8fafc',
          padding: '64px',
          fontFamily: 'system-ui, sans-serif',
          border: '1px solid #27272a',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              backgroundColor: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              fontWeight: 700,
              color: '#ffffff',
            }}
          >
            Q
          </div>
          <span style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em' }}>
            {BRAND.name}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '900px' }}>
          <div
            style={{
              fontSize: '62px',
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            Talk-to-Your-Data AI BI Dashboard
          </div>
          <div style={{ fontSize: '28px', color: '#a1a1aa', lineHeight: 1.35 }}>
            100% browser-local DuckDB-Wasm analytics with read-only Gemini 2.5 Flash SQL planning.
            Raw rows never leave your device.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', fontSize: '20px' }}>
          <div
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              border: '1px solid #059669',
              color: '#34d399',
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
            }}
          >
            Zero-Login
          </div>
          <div
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              border: '1px solid #27272a',
              color: '#e4e4e7',
            }}
          >
            DuckDB-Wasm Web Worker
          </div>
          <div
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              border: '1px solid #27272a',
              color: '#e4e4e7',
            }}
          >
            Executive PDF Report
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}

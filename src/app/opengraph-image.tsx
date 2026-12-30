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
          backgroundColor: '#0a0b0a',
          color: '#f4f5f4',
          padding: '64px',
          fontFamily: 'system-ui, sans-serif',
          border: '1px solid #262927',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <svg width="48" height="48" viewBox="0 0 32 32" fill="none">
            <rect x="1" y="1" width="30" height="30" rx="8" fill="#f4f5f4" />
            <rect x="10" y="17" width="3" height="5" rx="1" fill="#111211" opacity="0.45" />
            <rect x="14.5" y="13.5" width="3" height="8.5" rx="1" fill="#111211" opacity="0.75" />
            <rect x="19" y="9.5" width="3" height="12.5" rx="1" fill="#059669" />
          </svg>
          <span style={{ fontSize: '30px', fontWeight: 700, letterSpacing: '-0.02em' }}>
            {BRAND.name}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
          <div
            style={{
              fontSize: '60px',
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: '-0.03em',
            }}
          >
            Talk-to-Your-Data AI BI Dashboard
          </div>
          <div style={{ fontSize: '27px', color: '#9ea4a0', lineHeight: 1.38 }}>
            100% browser-local DuckDB-Wasm analytics with read-only Gemini 2.5 Flash SQL planning.
            Raw rows never leave your device.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '19px' }}>
          <div
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              border: '1px solid #059669',
              color: '#6ee7b7',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
            }}
          >
            Zero-Login
          </div>
          <div
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              border: '1px solid #262927',
              color: '#e4e6e4',
            }}
          >
            DuckDB-Wasm Worker
          </div>
          <div
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              border: '1px solid #262927',
              color: '#e4e6e4',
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

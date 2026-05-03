import { ImageResponse } from 'next/og';

export const alt =
  'AuditFlow — Autonomous AI Audit Agent. Find where your team\'s time disappears, automatically.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background:
            'linear-gradient(135deg, #FAFAFA 0%, #F0FAF6 60%, #E5F3ED 100%)',
          display: 'flex',
          flexDirection: 'column',
          padding: '64px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          position: 'relative',
        }}
      >
        {/* Subtle grid pattern */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage:
              'linear-gradient(to right, rgba(26,26,26,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.04) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />

        {/* Soft green orb */}
        <div
          style={{
            position: 'absolute',
            top: -200,
            right: -200,
            width: 700,
            height: 700,
            borderRadius: 9999,
            background:
              'radial-gradient(circle, rgba(61,155,127,0.25) 0%, rgba(61,155,127,0.0) 70%)',
            display: 'flex',
          }}
        />

        {/* Top: brand */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            zIndex: 1,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #3D9B7F 0%, #2F7A63 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(61,155,127,0.32)',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="32"
              height="32"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 22h14M5 2h14" />
              <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
              <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
            </svg>
          </div>
          <div
            style={{
              fontSize: 36,
              fontWeight: 800,
              color: '#1A1A1A',
              letterSpacing: -0.6,
            }}
          >
            AuditFlow
          </div>
        </div>

        {/* Middle: headline */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            flex: 1,
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: 600,
              color: '#3D9B7F',
              textTransform: 'uppercase',
              letterSpacing: 3.2,
              marginBottom: 24,
            }}
          >
            Autonomous AI Audit Agent
          </div>
          <div
            style={{
              fontSize: 76,
              fontWeight: 800,
              color: '#1A1A1A',
              letterSpacing: -2.6,
              lineHeight: 1,
              marginBottom: 12,
              maxWidth: 940,
            }}
          >
            Find where your team's time disappears.
          </div>
          <div
            style={{
              fontSize: 76,
              fontWeight: 800,
              color: '#3D9B7F',
              letterSpacing: -2.6,
              lineHeight: 1,
            }}
          >
            Automatically.
          </div>
        </div>

        {/* Bottom: meta */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: 22,
              color: '#4A4A4A',
              fontWeight: 500,
            }}
          >
            Independent submission · Hourglass AI Agent Challenge
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 22px',
              borderRadius: 9999,
              background: '#3D9B7F',
              color: '#ffffff',
              fontSize: 20,
              fontWeight: 700,
              boxShadow: '0 8px 24px rgba(61,155,127,0.32)',
            }}
          >
            Try the demo →
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

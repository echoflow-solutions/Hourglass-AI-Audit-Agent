'use client';

import { useEffect } from 'react';

/**
 * Last-resort error boundary. Renders its own <html><body> because the root
 * layout has crashed. Keep it minimal and self-contained — no Tailwind
 * runtime, no external imports beyond React.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[global error]', error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#FAFAFA',
          color: '#1A1A1A',
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
          padding: 24,
        }}
      >
        <div style={{ maxWidth: 480, textAlign: 'center' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              background: '#3D9B7F',
              margin: '0 auto 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              fontWeight: 700,
              color: '#fff',
            }}
          >
            !
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, margin: '0 0 12px' }}>
            Something went wrong.
          </h1>
          <p
            style={{
              fontSize: 15,
              color: '#4A4A4A',
              lineHeight: 1.55,
              margin: '0 0 24px',
            }}
          >
            AuditFlow hit an unexpected error. The team has been notified. Try
            refreshing the page, or come back in a moment.
          </p>
          {error.digest && (
            <p
              style={{
                fontFamily:
                  'ui-monospace, SFMono-Regular, Menlo, Monaco, monospace',
                fontSize: 11,
                color: '#6B7280',
                textTransform: 'uppercase',
                letterSpacing: '0.14em',
                margin: '0 0 24px',
              }}
            >
              ref: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={() => reset()}
            style={{
              padding: '12px 24px',
              borderRadius: 9999,
              background: '#3D9B7F',
              color: '#fff',
              border: 'none',
              fontSize: 15,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 8px 24px -8px rgba(61,155,127,0.55)',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}

import { expect, it } from 'vitest';
import headers from '../../public/_headers?raw';

const csp = headers
  .split('\n')
  .find((line) => line.trim().startsWith('Content-Security-Policy:'));

it('blocks external connections, framing and active untrusted content', () => {
  expect(csp).toBeDefined();
  expect(csp).toContain("default-src 'none'");
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  expect(csp).not.toContain("'unsafe-eval'");
  expect(csp).toContain("connect-src 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'none'");
  expect(csp).toContain("form-action 'none'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(headers).toMatch(/^\s*X-Frame-Options: DENY\s*$/mu);
});

it('sets production privacy and MIME hardening headers', () => {
  expect(headers).toMatch(/^\s*X-Content-Type-Options: nosniff\s*$/mu);
  expect(headers).toMatch(/^\s*Referrer-Policy: no-referrer\s*$/mu);
  expect(headers).toMatch(/^\s*Cross-Origin-Opener-Policy: same-origin\s*$/mu);
  expect(headers).toMatch(
    /^\s*Cross-Origin-Resource-Policy: same-origin\s*$/mu,
  );
});

it('keeps automatic network, redirect and console sinks out of application source', () => {
  const modules = import.meta.glob('../../src/**/*.{ts,tsx}', {
    eager: true,
    import: 'default',
    query: '?raw',
  }) as Record<string, string>;
  const source = Object.values(modules).join('\n');

  expect(source).not.toMatch(
    /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(/u,
  );
  expect(source).not.toMatch(/\bsendBeacon\s*\(/u);
  expect(source).not.toMatch(
    /\b(?:window\.)?location\.(?:assign|replace)\s*\(/u,
  );
  expect(source).not.toMatch(/\b(?:window\.)?location\.href\s*=/u);
  expect(source).not.toMatch(/\bwindow\.open\s*\(/u);
  expect(source).not.toMatch(/\bconsole\.(?:log|info|warn|error)\s*\(/u);
});

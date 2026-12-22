import type { Request } from 'express';

/** Normalize so 127.0.0.1, ::1, ::ffff:127.0.0.1 compare equal. */
export function normalizeIp(ip: string): string {
  if (!ip || ip === 'unknown') return 'unknown';

  let value = ip.trim().toLowerCase();

  // strip IPv4-mapped IPv6 prefix
  if (value.startsWith('::ffff:')) {
    value = value.slice(7);
  }

  // treat all loopback forms as one
  if (value === '::1' || value === '127.0.0.1') {
    return '127.0.0.1';
  }

  return value;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  let raw: string;

  if (typeof forwarded === 'string' && forwarded.length > 0) {
    raw = forwarded.split(',')[0].trim();
  } else {
    raw = req.ip || req.socket.remoteAddress || 'unknown';
  }

  return normalizeIp(raw);
}
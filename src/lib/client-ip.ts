/**
 * Headers that carry the visitor's IP address, for Better Auth's per-visitor rate limits.
 * Railway's edge sets X-Real-IP. Better Auth's default, X-Forwarded-For, can hold several
 * addresses, which it won't trust; every visitor then shares one limit, and a few bad
 * sign-ins by one person block everyone. On another host, use the header its proxy sets.
 */
export const CLIENT_IP_HEADERS = ["x-real-ip"];

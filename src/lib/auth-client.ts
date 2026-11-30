import { adminClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

// `process.env` is not populated in the browser bundle, so the client-side
// base URL must come from a VITE_-prefixed variable. Prefer the explicit auth
// origin, then the canonical site origin, and only fall back to localhost in
// development. better-auth appends `/api/auth` itself — only the origin is needed.
const clientOrigin =
	import.meta.env.VITE_APP_ORIGIN?.trim() ||
	import.meta.env.VITE_SITE_URL?.trim() ||
	'http://localhost:3000';

export const authClient = createAuthClient({
	baseURL: clientOrigin,
	plugins: [adminClient()],
});

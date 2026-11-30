import { createRouter as createTanStackRouter } from '@tanstack/react-router';
import ErrorPage from './components/layout/error';
import NotFoundPage from './components/layout/not-found';
import PendingPage from './components/layout/pending';
import { routeTree } from './routeTree.gen';

export function getRouter() {
	const router = createTanStackRouter({
		routeTree,
		scrollRestoration: true,
		defaultPreload: 'intent',
		defaultPreloadStaleTime: 0,
		defaultNotFoundComponent: NotFoundPage,
		defaultErrorComponent: ErrorPage,
		defaultPendingComponent: PendingPage,
		defaultPendingMs: 300,
		defaultPendingMinMs: 200,
	});

	return router;
}

declare module '@tanstack/react-router' {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}

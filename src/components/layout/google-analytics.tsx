import { useRouterState } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { getMeasurementId } from '@/lib/analytics';

declare global {
	interface Window {
		gtag?: (...args: unknown[]) => void;
	}
}

/** Sends a page_view on initial load and every client-side navigation. */
export function GoogleAnalytics() {
	const href = useRouterState({ select: (state) => state.location.href });
	const measurementId = getMeasurementId();
	const lastSentHref = useRef<string | null>(null);

	useEffect(() => {
		if (!measurementId) {
			return;
		}

		// Count public visitor traffic only — no dashboard or auth page views.
		if (
			href.startsWith('/dashboard') ||
			href.startsWith('/auth') ||
			href.startsWith('/api')
		) {
			return;
		}

		const frame = requestAnimationFrame(() => {
			if (lastSentHref.current === href) {
				return;
			}
			lastSentHref.current = href;
			// Let gtag derive page_title from document.title; page_path is exact.
			window.gtag?.('event', 'page_view', { page_path: href });
		});

		return () => cancelAnimationFrame(frame);
	}, [href, measurementId]);

	return null;
}

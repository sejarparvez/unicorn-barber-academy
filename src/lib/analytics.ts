/** Optional Google Analytics 4 integration. Disabled when no valid ID is set. */

const GA_ID_PATTERN = /^G-[A-Z0-9]+$/i;

export const GA_SCRIPT_SRC = 'https://www.googletagmanager.com/gtag/js';

export function getMeasurementId(): string | null {
	const value = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
	return value && GA_ID_PATTERN.test(value) ? value : null;
}

/** Initialises gtag without sending an automatic page_view (handled on navigation). */
export function gaBootstrapScript(id: string): string {
	return [
		'window.dataLayer=window.dataLayer||[];',
		'function gtag(){dataLayer.push(arguments);}',
		"gtag('js',new Date());",
		`gtag('config',${JSON.stringify(id)},{send_page_view:false});`,
	].join('');
}

import { SITE } from './site';

/**
 * Single source of truth for dates and money. All dates are rendered in the
 * academy's local timezone so server output and browser output agree.
 */
export function formatDate(
	iso: string | null | undefined,
	month: 'short' | 'long' = 'short',
): string {
	if (!iso) {
		return '—';
	}

	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return '—';
	}

	return new Intl.DateTimeFormat(SITE.locale, {
		day: 'numeric',
		month,
		year: 'numeric',
		timeZone: SITE.timeZone,
	}).format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
	if (!iso) {
		return '—';
	}

	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return '—';
	}

	return new Intl.DateTimeFormat(SITE.locale, {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		hourCycle: 'h23',
		minute: '2-digit',
		timeZone: SITE.timeZone,
	}).format(date);
}

/** Formats an amount in Bangladeshi Taka, e.g. 12000 → "৳12,000". */
export function formatTaka(amount: number): string {
	return `৳${amount.toLocaleString('en-US')}`;
}

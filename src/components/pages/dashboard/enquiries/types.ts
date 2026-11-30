import { formatDate, formatDateTime } from '@/lib/format';

export type EnquiryStatus = 'new' | 'in_progress' | 'resolved' | 'spam';

export const ENQUIRY_STATUSES = [
	'new',
	'in_progress',
	'resolved',
	'spam',
] as const satisfies readonly EnquiryStatus[];

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
	new: 'New',
	in_progress: 'In progress',
	resolved: 'Resolved',
	spam: 'Spam',
};

export function formatEnquiryDate(value: string) {
	return formatDate(value);
}

export function formatEnquiryDateTime(value: string) {
	return formatDateTime(value);
}

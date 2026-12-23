import { db } from '@/lib/db';
import { SITE } from '@/lib/site';
import { escapeHtml, sendMail } from '@/server/mail';

const mutableStatuses = ['applied', 'waitlisted', 'active'] as const;

type DbClient = Pick<typeof db, 'enrollment'>;

export async function assertMutable(
	enrollmentId: string,
	client: DbClient = db,
) {
	const enrollment = await client.enrollment.findUnique({
		where: { id: enrollmentId },
		select: {
			id: true,
			status: true,
			agreedPrice: true,
			currentGrantId: true,
			certificates: {
				where: { isCurrent: true },
				select: { id: true },
			},
			user: { select: { email: true, name: true } },
		},
	});

	if (!enrollment) {
		throw new Error('That enrolment no longer exists.');
	}
	if (
		!mutableStatuses.includes(
			enrollment.status as (typeof mutableStatuses)[number],
		)
	) {
		throw new Error('Discounts cannot be changed for this application status.');
	}
	if (enrollment.certificates.length > 0) {
		throw new Error(
			'A certificate has already been issued for this enrolment.',
		);
	}
	return enrollment;
}

/** Best-effort notice when a discount changes an active student's balance. */
export async function notifyDiscountChange(
	email: string,
	name: string,
	action: 'granted' | 'revoked',
	balance: number,
): Promise<void> {
	const sent = await sendMail({
		to: email,
		subject: `Your fee has been updated | ${SITE.name}`,
		html: [
			`<p>Hi ${escapeHtml(name)},</p>`,
			`<p>A discount was ${action} on your enrolment. Your current balance is <strong>${balance}</strong> BDT.</p>`,
			`<p><a href="${SITE.url}/dashboard/my-payments">View your payments</a></p>`,
		].join(''),
	});
	if (!sent) {
		console.error(
			`[discounts] Could not notify ${email} about a ${action} discount.`,
		);
	}
}

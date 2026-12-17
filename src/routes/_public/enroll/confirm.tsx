import { IconCircleCheck, IconMail } from '@tabler/icons-react';
import {
	createFileRoute,
	Link,
	notFound,
	redirect,
} from '@tanstack/react-router';
import { EnrollmentStatusBadge } from '@/components/pages/enroll/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatDate } from '@/lib/format';
import { getMyEnrollmentDetail } from '@/server/enrollments';

type ConfirmSearch = { id?: string };

export const Route = createFileRoute('/_public/enroll/confirm')({
	validateSearch: (search: Record<string, unknown>): ConfirmSearch => ({
		id:
			typeof search.id === 'string' && search.id.trim()
				? search.id.trim()
				: undefined,
	}),
	beforeLoad: ({ context, location }) => {
		if (!context.session) {
			throw redirect({
				to: '/auth/signin',
				search: { redirect: location.href },
			});
		}
	},
	loaderDeps: ({ search }) => ({ id: search.id }),
	loader: async ({ deps }) => {
		if (!deps.id) {
			return null;
		}
		return getMyEnrollmentDetail({ data: { id: deps.id } });
	},
	head: () => ({
		meta: [
			{ title: 'Application received | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex, nofollow' },
		],
	}),
	component: ConfirmationPage,
});

function ConfirmationPage() {
	const enrollment = Route.useLoaderData();
	if (!enrollment) {
		throw notFound();
	}

	return (
		<main className="bg-background">
			<div className="container mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
				<div className="flex flex-col items-center text-center">
					<span
						aria-hidden="true"
						className="flex size-16 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary"
					>
						<IconCircleCheck className="size-8" stroke={1.75} />
					</span>
					<p className="mt-6 font-semibold text-[11px] text-primary uppercase tracking-[0.3em]">
						Application received
					</p>
					<h1 className="mt-3 text-balance font-semibold text-3xl tracking-tight sm:text-4xl">
						You&apos;re in the queue.
					</h1>
					<p className="mt-3 max-w-xl text-muted-foreground">
						We&apos;ve saved your application for{' '}
						<strong className="text-foreground">
							{enrollment.programTitle}
						</strong>{' '}
						— {enrollment.batchName} batch. Keep this reference handy.
					</p>
				</div>

				<Card className="border-primary/30">
					<CardContent className="flex flex-col gap-4 p-6 sm:p-8">
						<div className="flex flex-wrap items-center gap-2">
							<Badge
								variant="outline"
								className="border-primary/30 text-primary"
							>
								Reference: {enrollment.id}
							</Badge>
							<EnrollmentStatusBadge status={enrollment.status} />
						</div>
						<dl className="grid gap-4 text-sm sm:grid-cols-2">
							<div>
								<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
									Applied on
								</dt>
								<dd>{formatDate(enrollment.createdAt)}</dd>
							</div>
							<div>
								<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
									Batch starts
								</dt>
								<dd>{formatDate(enrollment.batchStartDate)}</dd>
							</div>
						</dl>
					</CardContent>
				</Card>

				<Card>
					<CardContent className="p-6 sm:p-8">
						<h2 className="font-semibold text-lg tracking-tight">
							What happens next
						</h2>
						<ol className="mt-4 flex flex-col gap-4">
							{[
								'Admissions reviews your application and batch availability.',
								'You get an email with the decision — usually within a few working days.',
								'If accepted, you pay your fee and get your onboarding steps here.',
							].map((step, index) => (
								<li key={step} className="flex gap-3">
									<span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary text-xs">
										{index + 1}
									</span>
									<span className="text-muted-foreground text-sm">{step}</span>
								</li>
							))}
						</ol>
						<p className="mt-5 flex items-center gap-2 text-muted-foreground text-xs">
							<IconMail className="size-4" stroke={1.75} aria-hidden="true" />A
							confirmation has been sent to your email address.
						</p>
					</CardContent>
				</Card>

				<div className="flex flex-col gap-3 sm:flex-row">
					<Button
						className="min-h-11"
						render={
							<Link
								to="/dashboard/my-programs/$enrollmentId"
								params={{ enrollmentId: enrollment.id }}
							/>
						}
					>
						Track my application
					</Button>
					<Button
						variant="outline"
						className="min-h-11"
						render={<Link to="/contact" />}
					>
						Ask admissions a question
					</Button>
				</div>
			</div>
		</main>
	);
}

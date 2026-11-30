import { IconArrowLeft, IconCheck, IconSchool } from '@tabler/icons-react';
import {
	createFileRoute,
	Link,
	notFound,
	useRouter,
} from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EnrollmentStatusBadge } from '@/components/pages/enroll/status-badge';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatDateTime, formatTaka } from '@/lib/format';
import {
	getMyEnrollmentDetail,
	withdrawMyEnrollment,
} from '@/server/enrollments';

export const Route = createFileRoute('/dashboard/my-programs/$enrollmentId')({
	loader: ({ params }) =>
		getMyEnrollmentDetail({ data: { id: params.enrollmentId } }),
	head: () => ({
		meta: [
			{ title: 'My application | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex, nofollow' },
		],
	}),
	component: MyApplicationPage,
});

const ONBOARDING_STEPS = [
	{ id: 'fees', label: 'Settle your fee', to: '/dashboard/my-payments' },
	{
		id: 'schedule',
		label: 'Note your class schedule',
		to: '/dashboard/my-programs',
	},
	{ id: 'contact', label: 'Confirm details with admissions', to: '/contact' },
] as const;

function MyApplicationPage() {
	const enrollment = Route.useLoaderData();
	if (!enrollment) {
		throw notFound();
	}

	const router = useRouter();
	const [withdrawOpen, setWithdrawOpen] = useState(false);
	const [reason, setReason] = useState('');
	const [pending, setPending] = useState(false);
	const [done, setDone] = useState<string[]>([]);

	useEffect(() => {
		try {
			const raw = localStorage.getItem(`onboarding:${enrollment.id}`);
			if (raw) {
				setDone(JSON.parse(raw) as string[]);
			}
		} catch {
			// Ignore corrupt local state.
		}
	}, [enrollment.id]);

	const toggleStep = (id: string) => {
		const next = done.includes(id)
			? done.filter((item) => item !== id)
			: [...done, id];
		setDone(next);
		localStorage.setItem(`onboarding:${enrollment.id}`, JSON.stringify(next));
	};

	const withdraw = async () => {
		setPending(true);
		try {
			await withdrawMyEnrollment({ data: { id: enrollment.id, reason } });
			setWithdrawOpen(false);
			await router.invalidate();
			toast.success('Application withdrawn.');
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Could not withdraw the application.',
			);
		} finally {
			setPending(false);
		}
	};

	const canWithdraw =
		enrollment.status === 'applied' || enrollment.status === 'waitlisted';

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-4 pt-0">
			<div>
				<Button
					variant="ghost"
					size="sm"
					className="-ml-2 min-h-11"
					render={<Link to="/dashboard/my-programs" />}
				>
					<IconArrowLeft className="size-4" stroke={1.75} />
					My programs
				</Button>
				<div className="mt-2 flex flex-wrap items-center gap-2">
					<h1 className="font-semibold text-2xl tracking-tight">
						{enrollment.programTitle}
					</h1>
					<EnrollmentStatusBadge status={enrollment.status} />
					{enrollment.admissionNo ? (
						<Badge variant="outline" className="border-primary/30 text-primary">
							{enrollment.admissionNo}
						</Badge>
					) : null}
				</div>
				<p className="mt-1 text-muted-foreground text-sm">
					{enrollment.batchName} batch · applies{' '}
					{formatDate(enrollment.createdAt)}
				</p>
			</div>

			{enrollment.status === 'active' ? (
				<Card className="border-primary/30">
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<IconCheck className="size-5 text-primary" stroke={1.75} />
							Getting started
						</CardTitle>
					</CardHeader>
					<CardContent>
						<ul className="flex flex-col gap-2">
							{ONBOARDING_STEPS.map((step) => {
								const checked = done.includes(step.id);
								return (
									<li key={step.id}>
										<label className="flex min-h-11 items-center gap-3 rounded-md border border-border/60 px-3 py-2">
											<input
												type="checkbox"
												checked={checked}
												onChange={() => toggleStep(step.id)}
												className="size-5 shrink-0 accent-primary"
											/>
											<Link to={step.to} className="text-sm hover:text-primary">
												{step.label}
											</Link>
										</label>
									</li>
								);
							})}
						</ul>
						<p className="mt-3 text-muted-foreground text-xs">
							Your checklist is saved on this device only.
						</p>
					</CardContent>
				</Card>
			) : null}

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconSchool className="size-5 text-primary" stroke={1.75} />
						Application details
					</CardTitle>
				</CardHeader>
				<CardContent>
					<dl className="grid gap-4 text-sm sm:grid-cols-2">
						<div>
							<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
								Batch starts
							</dt>
							<dd>{formatDate(enrollment.batchStartDate)}</dd>
						</div>
						<div>
							<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
								Schedule
							</dt>
							<dd>{enrollment.batchSchedule}</dd>
						</div>
						<div>
							<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
								Agreed fee
							</dt>
							<dd className="tabular-nums">
								{formatTaka(enrollment.agreedPrice)}
							</dd>
						</div>
						<div>
							<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
								Balance
							</dt>
							<dd className="font-medium tabular-nums">
								{formatTaka(enrollment.balance)}
							</dd>
						</div>
						{enrollment.decidedAt ? (
							<div>
								<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
									Decision
								</dt>
								<dd>{formatDateTime(enrollment.decidedAt)}</dd>
							</div>
						) : null}
					</dl>
					<div className="mt-5 flex flex-wrap gap-2">
						<Button
							variant="outline"
							className="min-h-11"
							render={<Link to="/dashboard/my-payments" />}
						>
							View payments
						</Button>
						<Button
							variant="outline"
							className="min-h-11"
							render={
								<Link
									to="/programs/$slug"
									params={{ slug: enrollment.programSlug }}
								/>
							}
						>
							About the program
						</Button>
						{canWithdraw ? (
							<Button
								variant="ghost"
								className="min-h-11 text-destructive hover:text-destructive"
								onClick={() => setWithdrawOpen(true)}
							>
								Withdraw application
							</Button>
						) : null}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Status history</CardTitle>
				</CardHeader>
				<CardContent>
					<ol className="flex flex-col gap-3">
						{enrollment.events.map((event) => (
							<li key={event.id} className="border-border/60 border-l-2 pl-3">
								<p className="text-sm">
									{event.fromStatus ?? 'new'} → {event.toStatus}
								</p>
								{event.reason ? (
									<p className="text-muted-foreground text-xs">
										{event.reason}
									</p>
								) : null}
								<p className="text-muted-foreground text-[11px]">
									{formatDateTime(event.createdAt)}
								</p>
							</li>
						))}
						{enrollment.events.length === 0 ? (
							<li className="text-muted-foreground text-sm">
								Your application was received.
							</li>
						) : null}
					</ol>
				</CardContent>
			</Card>

			<AlertDialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Withdraw this application?</AlertDialogTitle>
						<AlertDialogDescription>
							This cannot be undone here. Contact admissions if you change your
							mind.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<label htmlFor="withdraw-reason" className="flex flex-col gap-1">
						<span className="text-sm font-medium">Reason</span>
						<Textarea
							id="withdraw-reason"
							value={reason}
							onChange={(event) => setReason(event.target.value)}
							placeholder="Tell us why you are withdrawing"
						/>
					</label>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
						<AlertDialogAction
							disabled={pending || reason.trim().length < 10}
							onClick={(event) => {
								event.preventDefault();
								void withdraw();
							}}
						>
							Withdraw application
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

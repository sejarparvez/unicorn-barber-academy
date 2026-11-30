import {
	IconArrowLeft,
	IconCertificate,
	IconMail,
	IconSchool,
} from '@tabler/icons-react';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { EnrollmentStatusBadge } from '@/components/pages/enroll/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, formatDateTime, formatTaka } from '@/lib/format';
import {
	type AdminStudentProfile,
	getAdminStudentProfile,
} from '@/server/admin/enrollments';

export const Route = createFileRoute('/dashboard/_admin/students/$studentId')({
	loader: ({ params }) =>
		getAdminStudentProfile({ data: { id: params.studentId } }),
	head: () => ({
		meta: [
			{ title: 'Student profile | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex, nofollow' },
		],
	}),
	component: StudentProfilePage,
});

function StudentProfilePage() {
	const profile = Route.useLoaderData();
	if (!profile) {
		throw notFound();
	}
	return <Profile profile={profile} />;
}

function Profile({ profile }: { profile: AdminStudentProfile }) {
	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 pt-0">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<Button
						variant="ghost"
						size="sm"
						className="-ml-2 min-h-11"
						render={<Link to="/dashboard/students" />}
					>
						<IconArrowLeft className="size-4" stroke={1.75} />
						All students
					</Button>
					<h1 className="mt-2 font-semibold text-2xl tracking-tight">
						{profile.name}
					</h1>
					<p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-sm">
						<span className="flex items-center gap-1.5">
							<IconMail className="size-4" stroke={1.75} />
							{profile.email}
						</span>
						<span>Joined {formatDate(profile.createdAt)}</span>
					</p>
				</div>
				<Button
					variant="outline"
					className="min-h-11"
					render={<Link to="/dashboard/applications" />}
				>
					Open applications
				</Button>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconSchool className="size-5 text-primary" stroke={1.75} />
						Enrolments ({profile.enrollments.length})
					</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-3">
					{profile.enrollments.length === 0 ? (
						<p className="text-muted-foreground text-sm">No enrolments yet.</p>
					) : (
						profile.enrollments.map((enrollment) => (
							<div
								key={enrollment.id}
								className="rounded-xl border border-border/70 p-4"
							>
								<div className="flex flex-wrap items-center gap-2">
									<Link
										to="/dashboard/applications/$enrollmentId"
										params={{ enrollmentId: enrollment.id }}
										className="font-medium text-foreground hover:text-primary"
									>
										{enrollment.programTitle}
									</Link>
									<EnrollmentStatusBadge status={enrollment.status} />
									{enrollment.admissionNo ? (
										<Badge variant="outline">{enrollment.admissionNo}</Badge>
									) : null}
									{enrollment.certificateNo ? (
										<Badge
											variant="outline"
											className="border-primary/30 text-primary"
										>
											<IconCertificate className="mr-1 size-3" />
											{enrollment.certificateNo}
										</Badge>
									) : null}
								</div>
								<dl className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
									<div>
										<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
											Batch
										</dt>
										<dd>{enrollment.batchName}</dd>
									</div>
									<div>
										<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
											Paid
										</dt>
										<dd className="tabular-nums">
											{formatTaka(
												enrollment.totalPaid - enrollment.totalRefunded,
											)}
										</dd>
									</div>
									<div>
										<dt className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
											Discount
										</dt>
										<dd className="tabular-nums">
											{formatTaka(enrollment.discountAmount)}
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
								</dl>
							</div>
						))
					)}
				</CardContent>
			</Card>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Activity timeline</CardTitle>
					</CardHeader>
					<CardContent>
						{profile.events.length === 0 ? (
							<p className="text-muted-foreground text-sm">
								No status changes yet.
							</p>
						) : (
							<ul className="flex flex-col gap-3">
								{profile.events.map((event) => (
									<li
										key={event.id}
										className="border-border/60 border-l-2 pl-3"
									>
										<p className="text-sm">
											{event.fromStatus ?? 'new'} → {event.toStatus}
										</p>
										{event.reason ? (
											<p className="text-muted-foreground text-xs">
												{event.reason}
											</p>
										) : null}
										<p className="text-muted-foreground text-[11px]">
											{event.actorName ?? 'Admin'} ·{' '}
											{formatDateTime(event.createdAt)}
										</p>
									</li>
								))}
							</ul>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Team notes</CardTitle>
					</CardHeader>
					<CardContent>
						{profile.notes.length === 0 ? (
							<p className="text-muted-foreground text-sm">No notes yet.</p>
						) : (
							<ul className="flex flex-col gap-3">
								{profile.notes.map((note) => (
									<li
										key={note.id}
										className="rounded-lg border border-border/60 p-3"
									>
										<p className="text-sm">{note.body}</p>
										<p className="mt-1 text-muted-foreground text-[11px]">
											{note.authorName ?? 'Admin'} ·{' '}
											{formatDateTime(note.createdAt)}
										</p>
									</li>
								))}
							</ul>
						)}
					</CardContent>
				</Card>
			</div>

			{profile.enquiries.length > 0 ? (
				<Card>
					<CardHeader>
						<CardTitle>Enquiries</CardTitle>
					</CardHeader>
					<CardContent>
						<ul className="flex flex-col gap-2 text-sm">
							{profile.enquiries.map((enquiry) => (
								<li key={enquiry.id} className="flex justify-between gap-3">
									<span>{enquiry.subject}</span>
									<span className="text-muted-foreground text-xs">
										{formatDate(enquiry.createdAt)}
									</span>
								</li>
							))}
						</ul>
					</CardContent>
				</Card>
			) : null}
		</div>
	);
}

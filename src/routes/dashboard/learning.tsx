import { IconCalendarEvent, IconClipboardCheck } from '@tabler/icons-react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { formatDateTime } from '@/lib/format';
import { getMyAttendance, type MyAttendance } from '@/server/attendance';
import { getMyEnrollments } from '@/server/enrollments';
import { getMyLearning, type MyLearning } from '@/server/learning';

type LearningSearch = { enrollmentId?: string };

export const Route = createFileRoute('/dashboard/learning')({
	validateSearch: (search: Record<string, unknown>): LearningSearch => ({
		enrollmentId:
			typeof search.enrollmentId === 'string' && search.enrollmentId.trim()
				? search.enrollmentId.trim()
				: undefined,
	}),
	loaderDeps: ({ search }) => ({ enrollmentId: search.enrollmentId }),
	loader: async ({ deps }) => {
		const enrollments = await getMyEnrollments();
		const [attendance, learning] = deps.enrollmentId
			? await Promise.all([
					getMyAttendance({ data: { enrollmentId: deps.enrollmentId } }),
					getMyLearning({ data: { enrollmentId: deps.enrollmentId } }),
				])
			: [null, null];
		return { enrollments, attendance, learning };
	},
	head: () => ({
		meta: [
			{ title: 'Timetable & attendance | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex, nofollow' },
		],
	}),
	component: LearningPage,
});

function LearningPage() {
	const { enrollments, attendance, learning } = Route.useLoaderData();
	const navigate = useNavigate({ from: '/dashboard/learning' });

	const options = enrollments.filter(
		(enrollment) =>
			enrollment.status === 'active' || enrollment.status === 'completed',
	);

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 pt-0">
			<div>
				<h1 className="font-semibold text-2xl tracking-tight">
					Timetable &amp; attendance
				</h1>
				<p className="mt-1 text-muted-foreground text-sm">
					Your scheduled classes and attendance record.
				</p>
			</div>

			<Select
				value={attendance?.enrollmentId ?? ''}
				onValueChange={(value) =>
					void navigate({ search: { enrollmentId: value ?? undefined } })
				}
			>
				<SelectTrigger
					className="min-h-11 w-full sm:w-80"
					aria-label="Choose a program"
				>
					<SelectValue placeholder="Choose an active program" />
				</SelectTrigger>
				<SelectContent>
					{options.map((enrollment) => (
						<SelectItem key={enrollment.id} value={enrollment.id}>
							{enrollment.programTitle} — {enrollment.batchName}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			{options.length === 0 ? (
				<Card>
					<CardContent className="py-12 text-center text-muted-foreground text-sm">
						You need an active program to see a timetable.{' '}
						<Link to="/enroll" className="text-primary hover:underline">
							Browse batches
						</Link>
					</CardContent>
				</Card>
			) : null}

			{attendance ? <AttendanceView data={attendance} /> : null}
			{learning ? <LearningView data={learning} /> : null}
		</div>
	);
}

function AttendanceView({ data }: { data: MyAttendance }) {
	return (
		<>
			<div className="grid gap-3 sm:grid-cols-4">
				<Card>
					<CardContent className="p-4">
						<p className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
							Attendance
						</p>
						<p className="mt-1 font-semibold text-2xl tabular-nums">
							{data.summary.percentage}%
						</p>
						<p className="text-muted-foreground text-xs">
							{data.summary.present + data.summary.late} of {data.summary.total}{' '}
							classes attended
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<p className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
							Present
						</p>
						<p className="mt-1 font-semibold text-2xl tabular-nums">
							{data.summary.present}
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<p className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
							Absent
						</p>
						<p className="mt-1 font-semibold text-2xl tabular-nums">
							{data.summary.absent}
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<p className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
							Schedule
						</p>
						<p className="mt-1 text-sm">{data.schedule}</p>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconCalendarEvent className="size-5 text-primary" stroke={1.75} />
						Class schedule
					</CardTitle>
				</CardHeader>
				<CardContent>
					{data.sessions.length === 0 ? (
						<p className="text-muted-foreground text-sm">
							No classes scheduled yet. Check back soon.
						</p>
					) : (
						<ul className="flex flex-col divide-y divide-border/60">
							{data.sessions.map((session) => (
								<li
									key={session.id}
									className="flex flex-wrap items-center justify-between gap-3 py-3"
								>
									<div>
										<p className="font-medium text-sm">
											{session.topic ?? 'Class session'}
										</p>
										<p className="text-muted-foreground text-xs">
											{formatDateTime(session.startsAt)}
										</p>
									</div>
									<div className="flex items-center gap-2">
										{session.status ? (
											<Badge variant="outline">{session.status}</Badge>
										) : (
											<Badge variant="outline">Upcoming</Badge>
										)}
										<IconClipboardCheck
											className="size-4 text-muted-foreground"
											aria-hidden="true"
										/>
									</div>
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>

			<Button
				variant="outline"
				className="min-h-11"
				render={
					<Link
						to="/dashboard/my-programs/$enrollmentId"
						params={{ enrollmentId: data.enrollmentId }}
					/>
				}
			>
				Back to my application
			</Button>
		</>
	);
}

function LearningView({ data }: { data: MyLearning }) {
	return (
		<>
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconClipboardCheck className="size-5 text-primary" stroke={1.75} />
						Your progress — {data.programTitle}
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex items-center gap-3">
						<div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
							<div
								className="h-full rounded-full bg-primary transition-all"
								style={{ width: `${data.percentage}%` }}
							/>
						</div>
						<span className="font-semibold text-sm tabular-nums">
							{data.completedModules}/{data.totalModules} modules
						</span>
					</div>
					<ul className="mt-4 flex flex-col divide-y divide-border/60">
						{data.modules.map((module) => (
							<li
								key={module.id}
								className="flex flex-wrap items-center justify-between gap-2 py-3"
							>
								<div>
									<p className="font-medium text-sm">{module.title}</p>
									<p className="text-muted-foreground text-xs">
										{module.description}
									</p>
								</div>
								<div className="flex items-center gap-2">
									{module.score !== null ? (
										<Badge variant="outline">{module.score}/100</Badge>
									) : null}
									<Badge variant="outline">
										{module.status.replace('_', ' ')}
									</Badge>
								</div>
							</li>
						))}
						{data.modules.length === 0 ? (
							<li className="py-3 text-muted-foreground text-sm">
								Modules will appear here once added.
							</li>
						) : null}
					</ul>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Course materials</CardTitle>
				</CardHeader>
				<CardContent>
					{data.materials.length === 0 ? (
						<p className="text-muted-foreground text-sm">
							No materials shared yet.
						</p>
					) : (
						<ul className="flex flex-col gap-2">
							{data.materials.map((material) => (
								<li
									key={material.id}
									className="rounded-lg border border-border/60 p-3"
								>
									<div className="flex flex-wrap items-center gap-2">
										<a
											href={material.url}
											target="_blank"
											rel="noopener noreferrer"
											className="font-medium text-sm text-primary hover:underline"
										>
											{material.title}
										</a>
										<Badge variant="outline">{material.type}</Badge>
									</div>
									{material.moduleTitle ? (
										<p className="text-muted-foreground text-[11px]">
											{material.moduleTitle}
										</p>
									) : null}
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>
		</>
	);
}

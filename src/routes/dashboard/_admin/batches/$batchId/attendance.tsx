import { IconArrowLeft, IconCalendarPlus } from '@tabler/icons-react';
import {
	createFileRoute,
	Link,
	notFound,
	useRouter,
} from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { formatDateTime } from '@/lib/format';
import {
	type AttendanceStatus,
	createBatchSession,
	getBatchAttendance,
	markAttendance,
} from '@/server/admin/attendance';

const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

export const Route = createFileRoute(
	'/dashboard/_admin/batches/$batchId/attendance',
)({
	loader: ({ params }) =>
		getBatchAttendance({ data: { batchId: params.batchId } }),
	head: () => ({
		meta: [
			{ title: 'Batch attendance | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex, nofollow' },
		],
	}),
	component: BatchAttendancePage,
});

function BatchAttendancePage() {
	const data = Route.useLoaderData();
	if (!data) {
		throw notFound();
	}

	const router = useRouter();
	const [startsAt, setStartsAt] = useState('');
	const [topic, setTopic] = useState('');
	const [saving, setSaving] = useState<string | null>(null);

	const addSession = async () => {
		if (!startsAt) {
			toast.error('Choose a date and time first.');
			return;
		}
		try {
			await createBatchSession({
				data: {
					batchId: data.batchId,
					startsAt: new Date(startsAt).toISOString(),
					topic: topic || undefined,
				},
			});
			setStartsAt('');
			setTopic('');
			await router.invalidate();
			toast.success('Class session added.');
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not add the session.',
			);
		}
	};

	const saveSession = async (
		sessionId: string,
		records: { enrollmentId: string; status: AttendanceStatus }[],
	) => {
		setSaving(sessionId);
		try {
			await markAttendance({ data: { sessionId, records } });
			await router.invalidate();
			toast.success('Attendance saved.');
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not save attendance.',
			);
		} finally {
			setSaving(null);
		}
	};

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 pt-0">
			<div>
				<Button
					variant="ghost"
					size="sm"
					className="-ml-2 min-h-11"
					render={<Link to="/dashboard/batches" />}
				>
					<IconArrowLeft className="size-4" stroke={1.75} />
					All batches
				</Button>
				<h1 className="mt-2 font-semibold text-2xl tracking-tight">
					{data.batchName}
				</h1>
				<p className="mt-1 text-muted-foreground text-sm">
					Schedule class sessions and mark attendance. Present and late count
					toward the attendance percentage.
				</p>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconCalendarPlus className="size-5 text-primary" stroke={1.75} />
						Add a class session
					</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
					<div className="flex flex-1 flex-col gap-1">
						<Label htmlFor="session-start">Date &amp; time</Label>
						<Input
							id="session-start"
							type="datetime-local"
							value={startsAt}
							onChange={(event) => setStartsAt(event.target.value)}
							className="h-11"
						/>
					</div>
					<div className="flex flex-1 flex-col gap-1">
						<Label htmlFor="session-topic">Topic (optional)</Label>
						<Input
							id="session-topic"
							value={topic}
							onChange={(event) => setTopic(event.target.value)}
							placeholder="e.g. Skin fade practice"
							className="h-11"
						/>
					</div>
					<Button
						type="button"
						className="min-h-11"
						onClick={() => void addSession()}
					>
						Add session
					</Button>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Attendance register</CardTitle>
				</CardHeader>
				<CardContent>
					{data.sessions.length === 0 ? (
						<p className="text-muted-foreground text-sm">
							No sessions yet. Add one above to start marking attendance.
						</p>
					) : (
						<div className="overflow-x-auto rounded-xl border border-border/70">
							<table className="admin-table w-full min-w-[720px] text-left text-sm">
								<thead className="border-border/60 border-b bg-muted/40 text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
									<tr>
										<th className="px-4 py-3">Student</th>
										{data.sessions.map((session) => (
											<th key={session.id} className="px-4 py-3">
												{formatDateTime(session.startsAt)}
											</th>
										))}
										<th className="px-4 py-3">Attendance</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border/60">
									{data.students.map((student) => (
										<tr key={student.enrollmentId}>
											<td className="px-4 py-3" data-label="Student">
												<span className="font-medium">{student.name}</span>
											</td>
											{data.sessions.map((session) => (
												<td
													key={session.id}
													className="px-4 py-3"
													data-label="Status"
												>
													<Select
														value={
															session.records[student.enrollmentId] ?? 'present'
														}
														onValueChange={(value) => {
															const current = data.sessions.find(
																(item) => item.id === session.id,
															);
															if (!current) {
																return;
															}
															const records = data.students.map((item) => ({
																enrollmentId: item.enrollmentId,
																status:
																	item.enrollmentId === student.enrollmentId
																		? (value as AttendanceStatus)
																		: (current.records[item.enrollmentId] ??
																			'present'),
															}));
															void saveSession(session.id, records);
														}}
													>
														<SelectTrigger
															className="h-11 w-32"
															aria-label={`Attendance for ${student.name}`}
														>
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															{STATUSES.map((status) => (
																<SelectItem key={status} value={status}>
																	{status}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</td>
											))}
											<td className="px-4 py-3" data-label="Attendance">
												<Badge variant="outline">{student.percentage}%</Badge>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
					{saving ? (
						<p className="mt-2 text-muted-foreground text-xs">Saving…</p>
					) : null}
				</CardContent>
			</Card>
		</div>
	);
}

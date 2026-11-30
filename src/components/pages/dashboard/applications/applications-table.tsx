import { Link, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { EnrollmentStatusBadge } from '@/components/pages/enroll/status-badge';
import type { EnrollmentStatus } from '@/components/pages/enroll/types';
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
import { formatDate } from '@/lib/format';
import {
	type AdminApplication,
	setEnrollmentStatus,
} from '@/server/admin/enrollments';
import {
	SortableHeader,
	type SortColumn,
	TablePagination,
	TableToolbar,
	useTableControls,
} from '../table-controls';
import { actionsFor } from './actions';

const COLUMNS: SortColumn<AdminApplication>[] = [
	{ key: 'applicant', label: 'Applicant', value: (row) => row.fullName },
	{
		key: 'program',
		label: 'Program & batch',
		value: (row) => `${row.programTitle} ${row.batchName}`,
	},
	{ key: 'applied', label: 'Applied', value: (row) => row.createdAt },
	{ key: 'status', label: 'Status', value: (row) => row.status },
];

export function ApplicationsTable({
	applications,
}: {
	applications: AdminApplication[];
}) {
	const controls = useTableControls(applications, {
		searchText: (application) => [
			application.fullName,
			application.studentEmail,
			application.phone,
			application.programTitle,
			application.admissionNo ?? '',
		],
		columns: COLUMNS,
		initialSort: { key: 'applied', direction: 'desc' },
	});

	if (applications.length === 0) {
		return (
			<div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-6 py-16 text-center">
				<p className="font-medium text-sm">No applications yet.</p>
				<p className="mt-1 text-muted-foreground text-sm">
					Applications submitted from the public site show up here.
				</p>
			</div>
		);
	}

	return (
		<>
			<TableToolbar
				query={controls.query}
				onQueryChange={controls.updateQuery}
				count={controls.total}
				placeholder="Search applications"
			/>
			<div className="overflow-x-auto rounded-xl border border-border/70">
				<table className="admin-table w-full min-w-[900px] text-left text-sm">
					<thead className="border-border/60 border-b bg-muted/40 font-medium text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
						<tr>
							{COLUMNS.map((column) => (
								<SortableHeader
									key={column.key}
									column={column}
									sort={controls.sort}
									onSort={controls.toggleSort}
								/>
							))}
							<th className="px-4 py-3 text-right">Actions</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-border/60">
						{controls.visible.map((application) => (
							<ApplicationRow key={application.id} application={application} />
						))}
					</tbody>
				</table>
			</div>
			<TablePagination
				page={controls.page}
				pageCount={controls.pageCount}
				onPageChange={controls.setPage}
			/>
		</>
	);
}

function ApplicationRow({ application }: { application: AdminApplication }) {
	const router = useRouter();
	const [isPending, setIsPending] = useState(false);
	const [decision, setDecision] = useState<{
		status: EnrollmentStatus;
		label: string;
	} | null>(null);
	const actions = actionsFor(application.status);

	async function changeStatus(status: EnrollmentStatus, label: string) {
		setIsPending(true);
		try {
			await setEnrollmentStatus({ data: { id: application.id, status } });
			await router.invalidate();
			toast.success(`${application.fullName}: ${label.toLowerCase()}.`);
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Could not update the application.',
			);
		} finally {
			setIsPending(false);
		}
	}

	return (
		<tr className="align-top transition-colors hover:bg-muted/30">
			<td className="px-4 py-4" data-label="Applicant">
				<div className="flex flex-col gap-0.5">
					<span className="font-medium text-foreground">
						{application.fullName}
					</span>
					<span className="text-muted-foreground text-xs">
						{application.studentEmail}
					</span>
					<span className="text-muted-foreground text-xs">
						{application.phone}
					</span>
				</div>
			</td>
			<td className="px-4 py-4" data-label="Program & batch">
				<div className="flex flex-col gap-0.5">
					<span className="font-medium text-foreground">
						{application.programTitle}
					</span>
					<span className="text-muted-foreground text-xs">
						{application.batchName} · {application.batchSchedule}
					</span>
					<span className="text-muted-foreground text-xs">
						Starts {formatDate(application.batchStartDate)}
					</span>
				</div>
			</td>
			<td
				className="px-4 py-4 text-muted-foreground text-xs"
				data-label="Applied"
			>
				{formatDate(application.createdAt)}
			</td>
			<td className="px-4 py-4" data-label="Status">
				<div className="flex flex-col items-start gap-1.5">
					<EnrollmentStatusBadge status={application.status} />
					{application.admissionNo ? (
						<Badge variant="outline" className="border-primary/30 text-primary">
							{application.admissionNo}
						</Badge>
					) : null}
				</div>
			</td>
			<td className="px-4 py-4" data-label="Actions">
				<div className="flex flex-wrap items-center justify-end gap-1.5">
					<Button
						variant="outline"
						size="sm"
						render={
							<Link
								to="/dashboard/applications/$enrollmentId"
								params={{ enrollmentId: application.id }}
							/>
						}
					>
						View form
					</Button>
					{actions.map((action) => (
						<Button
							key={action.status}
							variant={action.primary ? 'default' : 'outline'}
							size="sm"
							disabled={isPending}
							onClick={() =>
								setDecision({ status: action.status, label: action.label })
							}
						>
							{action.label}
						</Button>
					))}
				</div>
				<AlertDialog
					open={decision !== null}
					onOpenChange={(open) => {
						if (!open) {
							setDecision(null);
						}
					}}
				>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>
								{decision?.label} {application.fullName}?
							</AlertDialogTitle>
							<AlertDialogDescription>
								{decision?.status === 'active' && !application.admissionNo
									? 'Approving will generate an admission number, email the student and count this applicant against the batch capacity.'
									: `This changes the application status to ${decision?.label?.toLowerCase()} and notifies the student by email.`}
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
							<AlertDialogAction
								disabled={isPending}
								onClick={(event) => {
									event.preventDefault();
									if (!decision) {
										return;
									}
									const selected = decision;
									setDecision(null);
									void changeStatus(selected.status, selected.label);
								}}
							>
								Confirm {decision?.label?.toLowerCase()}
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</td>
		</tr>
	);
}

import { Link } from '@tanstack/react-router';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/format';
import { getInitials } from '@/lib/utils';
import type { AdminStudent } from '@/server/admin/enrollments';
import {
	SortableHeader,
	type SortColumn,
	TablePagination,
	TableToolbar,
	useTableControls,
} from '../table-controls';

const COLUMNS: SortColumn<AdminStudent>[] = [
	{ key: 'student', label: 'Student', value: (row) => row.name },
	{
		key: 'programs',
		label: 'Active programs',
		value: (row) => row.activePrograms.join(', '),
	},
	{
		key: 'applications',
		label: 'Applications',
		value: (row) => row.enrollmentCount,
	},
	{ key: 'joined', label: 'Joined', value: (row) => row.createdAt },
];

export function StudentsTable({ students }: { students: AdminStudent[] }) {
	const controls = useTableControls(students, {
		searchText: (student) => [
			student.name,
			student.email,
			...student.activePrograms,
		],
		columns: COLUMNS,
		initialSort: { key: 'joined', direction: 'desc' },
	});

	if (students.length === 0) {
		return (
			<div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-6 py-16 text-center">
				<p className="font-medium text-sm">No students yet.</p>
				<p className="mt-1 text-muted-foreground text-sm">
					Students appear here once they create an account.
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
				placeholder="Search students"
			/>
			<div className="overflow-x-auto rounded-xl border border-border/70">
				<table className="admin-table w-full min-w-[720px] text-left text-sm">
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
						</tr>
					</thead>
					<tbody className="divide-y divide-border/60">
						{controls.visible.map((student) => (
							<tr
								key={student.id}
								className="transition-colors hover:bg-muted/30"
							>
								<td className="px-4 py-4" data-label="Student">
									<div className="flex items-center gap-3">
										<Avatar className="size-9">
											{student.image ? (
												<AvatarImage src={student.image} alt="" />
											) : null}
											<AvatarFallback className="text-xs">
												{getInitials(student.name)}
											</AvatarFallback>
										</Avatar>
										<div className="flex flex-col gap-0.5">
											<Link
												to="/dashboard/students/$studentId"
												params={{ studentId: student.id }}
												className="font-medium text-foreground hover:text-primary"
											>
												{student.name}
											</Link>
											<span className="text-muted-foreground text-xs">
												{student.email}
											</span>
										</div>
									</div>
								</td>
								<td className="px-4 py-4" data-label="Active programs">
									{student.activePrograms.length === 0 ? (
										<span className="text-muted-foreground/60 text-xs">—</span>
									) : (
										<div className="flex flex-wrap gap-1.5">
											{student.activePrograms.map((program) => (
												<Badge
													key={program}
													variant="outline"
													className="border-primary/30 text-primary"
												>
													{program}
												</Badge>
											))}
										</div>
									)}
								</td>
								<td
									className="px-4 py-4 tabular-nums"
									data-label="Applications"
								>
									{student.enrollmentCount}
								</td>
								<td
									className="px-4 py-4 text-muted-foreground text-xs"
									data-label="Joined"
								>
									{formatDate(student.createdAt)}
								</td>
							</tr>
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

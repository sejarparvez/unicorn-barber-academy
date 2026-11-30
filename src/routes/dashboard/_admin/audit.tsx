import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import {
	type SortColumn,
	TablePagination,
	TableToolbar,
	useTableControls,
} from '@/components/pages/dashboard/table-controls';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { formatDateTime } from '@/lib/format';
import { type AdminAuditEntry, getAuditLog } from '@/server/admin/audit';

export const Route = createFileRoute('/dashboard/_admin/audit')({
	loader: () => getAuditLog({ data: { limit: 200 } }),
	head: () => ({
		meta: [
			{ title: 'Audit log | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex, nofollow' },
		],
	}),
	component: AuditPage,
});

const COLUMNS: SortColumn<AdminAuditEntry>[] = [
	{ key: 'createdAt', label: 'When', value: (row) => row.createdAt },
	{ key: 'action', label: 'Action', value: (row) => row.action },
	{ key: 'entity', label: 'Record', value: (row) => row.entityType },
	{ key: 'actor', label: 'By', value: (row) => row.actorName ?? '' },
];

function AuditPage() {
	const entries = Route.useLoaderData();
	const [entityType, setEntityType] = useState('');
	const controls = useTableControls(entries, {
		searchText: (entry) => [
			entry.action,
			entry.entityType,
			entry.entityId ?? '',
			entry.actorName ?? '',
			JSON.stringify(entry.metadata ?? {}),
		],
		columns: COLUMNS,
		initialSort: { key: 'createdAt', direction: 'desc' },
	});

	const visible = entityType
		? controls.visible.filter((entry) => entry.entityType === entityType)
		: controls.visible;

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 pt-0">
			<div>
				<h1 className="font-semibold text-2xl tracking-tight">Audit log</h1>
				<p className="mt-1 text-muted-foreground text-sm">
					An append-only record of admin actions. Entries cannot be edited or
					deleted.
				</p>
			</div>

			<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
				<TableToolbar
					query={controls.query}
					onQueryChange={controls.updateQuery}
					count={controls.total}
					placeholder="Search actions"
				/>
				<label
					htmlFor="audit-entity-type"
					className="flex items-center gap-2 text-sm"
				>
					<span className="text-muted-foreground">Record type</span>
					<Input
						id="audit-entity-type"
						value={entityType}
						onChange={(event) => setEntityType(event.target.value)}
						placeholder="e.g. enrollment"
						className="h-11 w-full sm:w-48"
					/>
				</label>
			</div>

			<div className="overflow-x-auto rounded-xl border border-border/70">
				<table className="admin-table w-full min-w-[720px] text-left text-sm">
					<thead className="border-border/60 border-b bg-muted/40 font-medium text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
						<tr>
							{COLUMNS.map((column) => (
								<th key={column.key} scope="col" className="px-4 py-3">
									{column.label}
								</th>
							))}
							<th className="px-4 py-3">Details</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-border/60">
						{visible.map((entry) => (
							<tr key={entry.id}>
								<td
									className="px-4 py-3 text-muted-foreground text-xs"
									data-label="When"
								>
									{formatDateTime(entry.createdAt)}
								</td>
								<td className="px-4 py-3" data-label="Action">
									<Badge variant="outline">{entry.action}</Badge>
								</td>
								<td className="px-4 py-3 font-mono text-xs" data-label="Record">
									{entry.entityType}
									{entry.entityId ? `: ${entry.entityId.slice(0, 8)}` : ''}
								</td>
								<td
									className="px-4 py-3 text-muted-foreground text-xs"
									data-label="By"
								>
									{entry.actorName ?? 'System'}
								</td>
								<td
									className="px-4 py-3 text-muted-foreground text-xs"
									data-label="Details"
								>
									{entry.ip ?? '—'}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			{visible.length === 0 ? (
				<p className="py-10 text-center text-muted-foreground text-sm">
					No audit entries match this filter.
				</p>
			) : null}
			<TablePagination
				page={controls.page}
				pageCount={controls.pageCount}
				onPageChange={controls.setPage}
			/>
		</div>
	);
}

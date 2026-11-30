import { createFileRoute } from '@tanstack/react-router';
import { ApplicationsTable } from '@/components/pages/dashboard/applications/applications-table';
import type { EnrollmentStatus } from '@/components/pages/enroll/types';
import { getAdminBatches } from '@/server/admin/batches';
import {
	ENROLLMENT_STATUSES,
	getAdminApplications,
} from '@/server/admin/enrollments';

type ApplicationSearch = {
	status?: EnrollmentStatus;
	batchId?: string;
};

export const Route = createFileRoute('/dashboard/_admin/applications/')({
	validateSearch: (search: Record<string, unknown>): ApplicationSearch => {
		const status =
			typeof search.status === 'string' &&
			(ENROLLMENT_STATUSES as readonly string[]).includes(search.status)
				? (search.status as EnrollmentStatus)
				: undefined;
		const batchId =
			typeof search.batchId === 'string' && search.batchId.trim()
				? search.batchId.trim()
				: undefined;
		return {
			...(status ? { status } : {}),
			...(batchId ? { batchId } : {}),
		};
	},
	loaderDeps: ({ search }) => ({
		status: search.status,
		batchId: search.batchId,
	}),
	loader: () => Promise.all([getAdminApplications(), getAdminBatches()]),
	head: () => ({
		meta: [
			{ title: 'Applications | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex' },
		],
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const [applications, batches] = Route.useLoaderData();
	const { status, batchId } = Route.useSearch();

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 pt-0">
			<div>
				<h1 className="font-semibold text-2xl tracking-tight">Applications</h1>
				<p className="text-muted-foreground text-sm">
					Review admission forms and move applicants through to enrolment.
				</p>
			</div>

			<ApplicationsTable
				applications={applications}
				batches={batches.map((batch) => ({ id: batch.id, name: batch.name }))}
				status={status}
				batchId={batchId}
			/>
		</div>
	);
}

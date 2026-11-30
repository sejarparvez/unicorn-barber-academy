import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/dashboard/_admin/batches/$batchId')({
	component: () => <Outlet />,
});

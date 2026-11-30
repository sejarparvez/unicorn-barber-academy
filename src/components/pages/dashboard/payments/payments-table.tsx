import { IconReceiptRefund, IconTrash } from '@tabler/icons-react';
import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import {
	formatPaymentDate,
	PAYMENT_METHOD_LABELS,
} from '@/components/pages/payments/types';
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatTaka } from '@/lib/utils';
import {
	type AdminPayment,
	deletePayment,
	refundPayment,
} from '@/server/admin/payments';
import {
	SortableHeader,
	type SortColumn,
	TablePagination,
	TableToolbar,
	useTableControls,
} from '../table-controls';

const COLUMNS: SortColumn<AdminPayment>[] = [
	{ key: 'paidAt', label: 'Date', value: (row) => row.paidAt },
	{ key: 'student', label: 'Student', value: (row) => row.studentName },
	{
		key: 'program',
		label: 'Program & batch',
		value: (row) => `${row.programTitle} ${row.batchName}`,
	},
	{ key: 'method', label: 'Method', value: (row) => row.method },
	{ key: 'reference', label: 'Reference', value: (row) => row.reference ?? '' },
	{
		key: 'amount',
		label: 'Amount',
		value: (row) => row.amount,
		className: 'px-4 py-3 text-right',
	},
];

export function PaymentsTable({ payments }: { payments: AdminPayment[] }) {
	const controls = useTableControls(payments, {
		searchText: (payment) => [
			payment.studentName,
			payment.studentEmail,
			payment.admissionNo ?? '',
			payment.programTitle,
			payment.reference ?? '',
		],
		columns: COLUMNS,
		initialSort: { key: 'paidAt', direction: 'desc' },
	});

	if (payments.length === 0) {
		return (
			<div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-6 py-16 text-center">
				<p className="font-medium text-sm">No payments recorded yet.</p>
				<p className="mt-1 text-muted-foreground text-sm">
					Record a payment once a student&apos;s admission is approved.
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
				placeholder="Search payments"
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
						{controls.visible.map((payment) => (
							<PaymentRow key={payment.id} payment={payment} />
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

function PaymentRow({ payment }: { payment: AdminPayment }) {
	const router = useRouter();
	const [isPending, setIsPending] = useState(false);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [refundOpen, setRefundOpen] = useState(false);
	const [refundAmount, setRefundAmount] = useState(
		String(payment.amount - payment.refundedAmount),
	);
	const [refundReason, setRefundReason] = useState('');

	const remaining = payment.amount - payment.refundedAmount;

	async function handleRefund() {
		setIsPending(true);
		try {
			await refundPayment({
				data: {
					paymentId: payment.id,
					amount: Number(refundAmount),
					method: 'cash',
					reason: refundReason,
				},
			});
			setRefundOpen(false);
			setRefundReason('');
			await router.invalidate();
			toast.success('Refund recorded.');
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not record the refund.',
			);
		} finally {
			setIsPending(false);
		}
	}

	async function handleDelete() {
		setIsPending(true);
		try {
			await deletePayment({ data: { id: payment.id } });
			setConfirmOpen(false);
			await router.invalidate();
			toast.success('Payment deleted.');
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Could not delete the payment.',
			);
		} finally {
			setIsPending(false);
		}
	}

	return (
		<tr className="align-top transition-colors hover:bg-muted/30">
			<td className="px-4 py-4 text-muted-foreground text-xs" data-label="Date">
				{formatPaymentDate(payment.paidAt)}
			</td>
			<td className="px-4 py-4" data-label="Student">
				<div className="flex flex-col gap-0.5">
					<span className="font-medium text-foreground">
						{payment.studentName}
					</span>
					<span className="text-muted-foreground text-xs">
						{payment.admissionNo ?? payment.studentEmail}
					</span>
				</div>
			</td>
			<td className="px-4 py-4" data-label="Program & batch">
				<div className="flex flex-col gap-0.5">
					<span className="font-medium text-foreground">
						{payment.programTitle}
					</span>
					<span className="text-muted-foreground text-xs">
						{payment.batchName} batch
					</span>
				</div>
			</td>
			<td className="px-4 py-4" data-label="Method">
				<Badge variant="outline" className="text-muted-foreground">
					{PAYMENT_METHOD_LABELS[payment.method]}
				</Badge>
			</td>
			<td
				className="px-4 py-4 text-muted-foreground text-xs"
				data-label="Reference"
			>
				{payment.reference ?? '—'}
			</td>
			<td
				className="px-4 py-4 text-right font-medium tabular-nums"
				data-label="Amount"
			>
				{formatTaka(payment.amount)}
				{payment.refundedAmount > 0 ? (
					<span className="mt-1 block font-normal text-[11px] text-muted-foreground">
						{formatTaka(payment.refundedAmount)} refunded
					</span>
				) : null}
			</td>
			<td className="px-4 py-4" data-label="Actions">
				<div className="flex items-center justify-end">
					<AlertDialog open={refundOpen} onOpenChange={setRefundOpen}>
						<Button
							variant="ghost"
							size="icon-sm"
							disabled={isPending || remaining <= 0}
							onClick={() => {
								setRefundAmount(String(remaining));
								setRefundOpen(true);
							}}
							aria-label="Refund payment"
							title="Refund payment"
						>
							<IconReceiptRefund stroke={1.75} />
						</Button>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>
									Refund part of {formatTaka(payment.amount)}?
								</AlertDialogTitle>
								<AlertDialogDescription>
									Up to {formatTaka(remaining)} can be refunded against this
									payment. The original record is kept for audit.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<div className="flex flex-col gap-3 py-2">
								<label
									htmlFor={`refund-amount-${payment.id}`}
									className="flex flex-col gap-1 text-sm"
								>
									Amount (BDT)
									<Input
										id={`refund-amount-${payment.id}`}
										type="number"
										min={1}
										max={remaining}
										value={refundAmount}
										onChange={(event) => setRefundAmount(event.target.value)}
									/>
								</label>
								<label
									htmlFor={`refund-reason-${payment.id}`}
									className="flex flex-col gap-1 text-sm"
								>
									Reason
									<Textarea
										id={`refund-reason-${payment.id}`}
										value={refundReason}
										onChange={(event) => setRefundReason(event.target.value)}
										placeholder="e.g. student withdrew before the first class"
									/>
								</label>
							</div>
							<AlertDialogFooter>
								<AlertDialogCancel disabled={isPending}>
									Cancel
								</AlertDialogCancel>
								<AlertDialogAction
									disabled={isPending || !refundReason.trim()}
									onClick={(event) => {
										event.preventDefault();
										void handleRefund();
									}}
								>
									Record refund
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>

					<AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
						<Button
							variant="ghost"
							size="icon-sm"
							className="text-destructive hover:bg-destructive/10 hover:text-destructive"
							onClick={() => setConfirmOpen(true)}
							aria-label="Delete payment"
							title="Delete payment"
						>
							<IconTrash stroke={1.75} />
						</Button>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>
									Delete {formatTaka(payment.amount)} payment?
								</AlertDialogTitle>
								<AlertDialogDescription>
									This removes the payment for {payment.studentName} on{' '}
									{formatPaymentDate(payment.paidAt)}. This action cannot be
									undone.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel disabled={isPending}>
									Cancel
								</AlertDialogCancel>
								<AlertDialogAction
									onClick={(event) => {
										event.preventDefault();
										void handleDelete();
									}}
									disabled={isPending}
									className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
								>
									{isPending ? 'Deleting…' : 'Delete payment'}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</div>
			</td>
		</tr>
	);
}

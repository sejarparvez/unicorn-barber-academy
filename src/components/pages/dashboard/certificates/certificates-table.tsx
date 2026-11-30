import {
	IconExternalLink,
	IconRefresh,
	IconRosetteDiscountCheck,
	IconTrash,
	IconX,
} from '@tabler/icons-react';
import { Link, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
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
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';
import {
	type AdminCertificate,
	archiveCertificate,
	reissueCertificate,
	setCertificateRevoked,
} from '@/server/admin/certificates';
import {
	SortableHeader,
	type SortColumn,
	TablePagination,
	TableToolbar,
	useTableControls,
} from '../table-controls';

const COLUMNS: SortColumn<AdminCertificate>[] = [
	{
		key: 'number',
		label: 'Certificate no.',
		value: (row) => row.certificateNo,
	},
	{ key: 'student', label: 'Student', value: (row) => row.studentName },
	{
		key: 'program',
		label: 'Program & batch',
		value: (row) => `${row.programTitle} ${row.batchName}`,
	},
	{ key: 'issued', label: 'Issued', value: (row) => row.issuedAt },
	{ key: 'status', label: 'Status', value: (row) => (row.revokedAt ? 1 : 0) },
];

export function CertificatesTable({
	certificates,
}: {
	certificates: AdminCertificate[];
}) {
	const controls = useTableControls(certificates, {
		searchText: (certificate) => [
			certificate.certificateNo,
			certificate.studentName,
			certificate.studentEmail,
			certificate.admissionNo ?? '',
			certificate.programTitle,
		],
		columns: COLUMNS,
		initialSort: { key: 'issued', direction: 'desc' },
	});

	if (certificates.length === 0) {
		return (
			<div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-6 py-16 text-center">
				<p className="font-medium text-sm">No certificates issued yet.</p>
				<p className="mt-1 text-muted-foreground text-sm">
					Issued certificates appear here with their verification number.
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
				placeholder="Search certificates"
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
						{controls.visible.map((certificate) => (
							<CertificateRow key={certificate.id} certificate={certificate} />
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

function CertificateRow({ certificate }: { certificate: AdminCertificate }) {
	const router = useRouter();
	const [isPending, setIsPending] = useState(false);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [revokeOpen, setRevokeOpen] = useState(false);
	const [revokeReason, setRevokeReason] = useState('');
	const [archiveReason, setArchiveReason] = useState('');
	const [reissueOpen, setReissueOpen] = useState(false);
	const [reissueReason, setReissueReason] = useState('');

	const isRevoked = certificate.revokedAt !== null;

	async function toggleRevoked() {
		setIsPending(true);
		try {
			await setCertificateRevoked({
				data: {
					id: certificate.id,
					revoked: !isRevoked,
					reason: revokeReason,
				},
			});
			await router.invalidate();
			toast.success(
				isRevoked ? 'Certificate reinstated.' : 'Certificate revoked.',
			);
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Could not update the certificate.',
			);
		} finally {
			setIsPending(false);
		}
	}

	async function handleArchive() {
		setIsPending(true);
		try {
			await archiveCertificate({
				data: { id: certificate.id, reason: archiveReason },
			});
			setConfirmOpen(false);
			setArchiveReason('');
			await router.invalidate();
			toast.success('Certificate archived. Its number stays reserved.');
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Could not archive the certificate.',
			);
		} finally {
			setIsPending(false);
		}
	}

	async function handleReissue() {
		setIsPending(true);
		try {
			const result = await reissueCertificate({
				data: { id: certificate.id, reason: reissueReason },
			});
			setReissueOpen(false);
			setReissueReason('');
			await router.invalidate();
			toast.success(`Reissued as ${result.certificateNo}.`);
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Could not reissue the certificate.',
			);
		} finally {
			setIsPending(false);
		}
	}

	return (
		<tr className="align-top transition-colors hover:bg-muted/30">
			<td className="px-4 py-4" data-label="Certificate no.">
				<Link
					to="/verify"
					search={{ no: certificate.certificateNo }}
					className="inline-flex items-center gap-1.5 font-medium text-foreground text-sm tabular-nums hover:text-primary"
				>
					{certificate.certificateNo}
					<IconExternalLink
						className="size-3.5 text-muted-foreground"
						stroke={1.75}
						aria-hidden="true"
					/>
				</Link>
			</td>
			<td className="px-4 py-4" data-label="Student">
				<div className="flex flex-col gap-0.5">
					<span className="font-medium text-foreground">
						{certificate.studentName}
					</span>
					<span className="text-muted-foreground text-xs">
						{certificate.admissionNo ?? certificate.studentEmail}
					</span>
				</div>
			</td>
			<td className="px-4 py-4" data-label="Program & batch">
				<div className="flex flex-col gap-0.5">
					<span className="font-medium text-foreground">
						{certificate.programTitle}
					</span>
					<span className="text-muted-foreground text-xs">
						{certificate.batchName} batch
					</span>
				</div>
			</td>
			<td
				className="px-4 py-4 text-muted-foreground text-xs"
				data-label="Issued"
			>
				{formatDate(certificate.issuedAt)}
				{certificate.issuedByName ? (
					<span className="block">by {certificate.issuedByName}</span>
				) : null}
			</td>
			<td className="px-4 py-4" data-label="Status">
				<div className="flex flex-wrap gap-1.5">
					{certificate.archivedAt ? (
						<Badge variant="outline">Archived</Badge>
					) : !certificate.isCurrent ? (
						<Badge variant="outline">Superseded</Badge>
					) : isRevoked ? (
						<Badge
							variant="outline"
							className="border-destructive/40 text-destructive"
						>
							Revoked
						</Badge>
					) : (
						<Badge variant="outline" className="border-primary/30 text-primary">
							Valid
						</Badge>
					)}
					{certificate.reissueCount > 0 ? (
						<Badge variant="outline">
							Reissued ×{certificate.reissueCount}
						</Badge>
					) : null}
				</div>
			</td>
			<td className="px-4 py-4" data-label="Actions">
				<div className="flex items-center justify-end gap-1">
					<Button
						variant="outline"
						size="sm"
						disabled={isPending}
						onClick={() => setRevokeOpen(true)}
					>
						{isRevoked ? (
							<IconRosetteDiscountCheck stroke={1.75} />
						) : (
							<IconX stroke={1.75} />
						)}
						{isRevoked ? 'Reinstate' : 'Revoke'}
					</Button>

					<AlertDialog open={revokeOpen} onOpenChange={setRevokeOpen}>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>
									{isRevoked ? 'Reinstate' : 'Revoke'}{' '}
									{certificate.certificateNo}?
								</AlertDialogTitle>
								<AlertDialogDescription>
									{isRevoked
										? 'This certificate will report as valid again on the public verification page.'
										: `The public verification page will immediately report ${certificate.certificateNo} as revoked. This can be reversed later.`}
								</AlertDialogDescription>
							</AlertDialogHeader>
							<label
								htmlFor="certificate-reason"
								className="flex flex-col gap-1"
							>
								<span className="text-sm font-medium">Reason</span>
								<Textarea
									id="certificate-reason"
									aria-label="Reason for changing certificate status"
									value={revokeReason}
									onChange={(event) => setRevokeReason(event.target.value)}
									placeholder="Recorded in the audit log"
								/>
							</label>
							<AlertDialogFooter>
								<AlertDialogCancel disabled={isPending}>
									Cancel
								</AlertDialogCancel>
								<AlertDialogAction
									onClick={(event) => {
										event.preventDefault();
										setRevokeOpen(false);
										void toggleRevoked();
										setRevokeReason('');
									}}
									disabled={isPending || revokeReason.trim().length < 10}
								>
									{isRevoked ? 'Reinstate certificate' : 'Revoke certificate'}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>

					<AlertDialog open={reissueOpen} onOpenChange={setReissueOpen}>
						<Button
							variant="ghost"
							size="icon-sm"
							disabled={isPending || !certificate.isCurrent}
							onClick={() => setReissueOpen(true)}
							aria-label="Reissue certificate"
							title="Reissue certificate"
						>
							<IconRefresh stroke={1.75} />
						</Button>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>
									Reissue {certificate.certificateNo}?
								</AlertDialogTitle>
								<AlertDialogDescription>
									The old number stays in the register as superseded and will no
									longer verify. A new number will be printed for{' '}
									{certificate.studentName}.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<label htmlFor="reissue-reason" className="flex flex-col gap-1">
								<span className="text-sm font-medium">Reason</span>
								<Textarea
									id="reissue-reason"
									value={reissueReason}
									onChange={(event) => setReissueReason(event.target.value)}
									placeholder="e.g. lost certificate, replacement requested"
								/>
							</label>
							<AlertDialogFooter>
								<AlertDialogCancel disabled={isPending}>
									Cancel
								</AlertDialogCancel>
								<AlertDialogAction
									disabled={isPending || reissueReason.trim().length < 10}
									onClick={(event) => {
										event.preventDefault();
										void handleReissue();
									}}
								>
									Reissue certificate
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>

					<AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
						<Button
							variant="ghost"
							size="icon-sm"
							className="text-destructive hover:bg-destructive/10 hover:text-destructive"
							disabled={!certificate.isCurrent}
							onClick={() => setConfirmOpen(true)}
							aria-label="Archive certificate"
							title="Archive certificate"
						>
							<IconTrash stroke={1.75} />
						</Button>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>
									Archive {certificate.certificateNo}?
								</AlertDialogTitle>
								<AlertDialogDescription>
									The certificate will stop verifying, but its number is kept
									permanently so it can never be printed for another student.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<label htmlFor="archive-reason" className="flex flex-col gap-1">
								<span className="text-sm font-medium">Reason</span>
								<Textarea
									id="archive-reason"
									value={archiveReason}
									onChange={(event) => setArchiveReason(event.target.value)}
									placeholder="e.g. issued in error"
								/>
							</label>
							<AlertDialogFooter>
								<AlertDialogCancel disabled={isPending}>
									Cancel
								</AlertDialogCancel>
								<AlertDialogAction
									disabled={isPending || archiveReason.trim().length < 10}
									onClick={(event) => {
										event.preventDefault();
										void handleArchive();
									}}
									className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
								>
									Archive certificate
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</div>
			</td>
		</tr>
	);
}

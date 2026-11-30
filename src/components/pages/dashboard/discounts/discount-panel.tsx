import { IconDiscount, IconReceiptRefund } from '@tabler/icons-react';
import { useRouter } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { EnrollmentStatus } from '@/components/pages/enroll/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatTaka } from '@/lib/format';
import {
	type DiscountGrantView,
	getDiscountGrants,
	getDiscountTemplates,
	grantDiscount,
	revokeDiscount,
} from '@/server/admin/discounts';

type Template = {
	id: string;
	name: string;
	type: 'fixed' | 'percent';
	value: number;
};

export function DiscountPanel({
	enrollmentId,
	status,
	agreedPrice,
	discountAmount,
}: {
	enrollmentId: string;
	status: EnrollmentStatus;
	agreedPrice: number;
	discountAmount: number;
}) {
	const router = useRouter();
	const editable = ['applied', 'waitlisted', 'active'].includes(status);
	const payable = Math.max(agreedPrice - discountAmount, 0);

	const [grants, setGrants] = useState<DiscountGrantView[]>([]);
	const [templates, setTemplates] = useState<Template[]>([]);
	const [type, setType] = useState<'fixed' | 'percent'>('percent');
	const [value, setValue] = useState('10');
	const [reason, setReason] = useState('');
	const [revokeReason, setRevokeReason] = useState('');
	const [pending, setPending] = useState(false);

	useEffect(() => {
		let active = true;
		Promise.all([
			getDiscountGrants({ data: { enrollmentId } }),
			getDiscountTemplates(),
		])
			.then(([rows, quickPicks]) => {
				if (active) {
					setGrants(rows);
					setTemplates(quickPicks);
				}
			})
			.catch(() => {
				if (active) {
					toast.error('Could not load discount history.');
				}
			});
		return () => {
			active = false;
		};
	}, [enrollmentId]);

	async function refresh() {
		setGrants(await getDiscountGrants({ data: { enrollmentId } }));
	}

	async function apply() {
		setPending(true);
		try {
			const result = await grantDiscount({
				data: {
					enrollmentId,
					type,
					value:
						type === 'percent'
							? Math.round(Number(value) * 100)
							: Number(value),
					reason,
				},
			});
			toast.success(
				`Discount of ${formatTaka(result.amount)} applied. New balance: ${formatTaka(result.balance)}.`,
			);
			setReason('');
			await refresh();
			await router.invalidate();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not apply discount.',
			);
		} finally {
			setPending(false);
		}
	}

	async function revoke() {
		setPending(true);
		try {
			const result = await revokeDiscount({
				data: { enrollmentId, reason: revokeReason },
			});
			toast.success(
				`Discount revoked. New balance: ${formatTaka(result.balance)}.`,
			);
			setRevokeReason('');
			await refresh();
			await router.invalidate();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not revoke discount.',
			);
		} finally {
			setPending(false);
		}
	}

	const current = grants.find((grant) => !grant.superseded && !grant.revoked);

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<IconDiscount className="size-5 text-primary" stroke={1.75} />
					Discount &amp; payable fee
				</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-5">
				<dl className="grid gap-2 sm:grid-cols-3">
					<div>
						<dt className="text-muted-foreground text-xs uppercase tracking-[0.14em]">
							Agreed fee
						</dt>
						<dd className="font-medium tabular-nums">
							{formatTaka(agreedPrice)}
						</dd>
					</div>
					<div>
						<dt className="text-muted-foreground text-xs uppercase tracking-[0.14em]">
							Discount
						</dt>
						<dd className="font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
							−{formatTaka(discountAmount)}
						</dd>
					</div>
					<div>
						<dt className="text-muted-foreground text-xs uppercase tracking-[0.14em]">
							Payable
						</dt>
						<dd className="font-semibold tabular-nums">
							{formatTaka(payable)}
						</dd>
					</div>
				</dl>

				{editable ? (
					<div className="flex flex-col gap-3 rounded-xl border border-border/70 p-4">
						<div className="flex gap-2">
							<Button
								type="button"
								size="sm"
								variant={type === 'percent' ? 'default' : 'outline'}
								onClick={() => {
									setType('percent');
									setValue('10');
								}}
							>
								Percent
							</Button>
							<Button
								type="button"
								size="sm"
								variant={type === 'fixed' ? 'default' : 'outline'}
								onClick={() => {
									setType('fixed');
									setValue('1000');
								}}
							>
								Fixed amount
							</Button>
						</div>

						{templates.length > 0 ? (
							<div className="flex flex-wrap gap-2">
								{templates.map((template) => (
									<Button
										key={template.id}
										type="button"
										size="sm"
										variant="outline"
										onClick={() => {
											setType(template.type);
											setValue(String(template.value));
										}}
									>
										{template.name}
									</Button>
								))}
							</div>
						) : null}

						<div className="grid gap-3 sm:grid-cols-2">
							<div className="flex flex-col gap-1">
								<Label htmlFor="discount-value">
									{type === 'percent' ? 'Percent (e.g. 12.5)' : 'Amount (BDT)'}
								</Label>
								<Input
									id="discount-value"
									type="number"
									min={type === 'percent' ? 0.01 : 1}
									max={type === 'percent' ? 100 : agreedPrice}
									step={type === 'percent' ? 0.01 : 1}
									value={value}
									onChange={(event) => setValue(event.target.value)}
								/>
							</div>
							<div className="flex flex-col gap-1">
								<Label htmlFor="discount-reason">Reason</Label>
								<Textarea
									id="discount-reason"
									value={reason}
									onChange={(event) => setReason(event.target.value)}
									placeholder="e.g. early-bird offer approved by owner"
								/>
							</div>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<Button
								type="button"
								disabled={pending || reason.trim().length < 10}
								onClick={() => void apply()}
							>
								{current ? 'Replace discount' : 'Apply discount'}
							</Button>
							<span className="text-muted-foreground text-xs">
								{type === 'percent'
									? `${value}% of ${formatTaka(agreedPrice)}`
									: `${formatTaka(Number(value) || 0)} off`}
							</span>
						</div>

						{current ? (
							<div className="flex flex-col gap-2 border-border/60 border-t pt-3 sm:flex-row">
								<Input
									aria-label="Reason for revoking the discount"
									value={revokeReason}
									onChange={(event) => setRevokeReason(event.target.value)}
									placeholder="Reason for revoking"
								/>
								<Button
									type="button"
									variant="outline"
									disabled={pending || revokeReason.trim().length < 10}
									onClick={() => void revoke()}
								>
									<IconReceiptRefund className="size-4" stroke={1.75} />
									Revoke discount
								</Button>
							</div>
						) : null}
					</div>
				) : (
					<p className="text-muted-foreground text-sm">
						Discounts can only be changed while the application is still open.
					</p>
				)}

				{grants.length > 0 ? (
					<ul className="flex flex-col gap-2 divide-y divide-border/60">
						{grants.map((grant) => (
							<li key={grant.id} className="py-2 text-sm">
								<div className="flex flex-wrap items-center gap-2">
									<span className="font-medium tabular-nums">
										{formatTaka(grant.amount)}
									</span>
									<span className="text-muted-foreground text-xs">
										{grant.type === 'percent'
											? `${grant.value / 100}%`
											: 'fixed'}
									</span>
									{grant.superseded ? (
										<Badge variant="outline">Superseded</Badge>
									) : null}
									{grant.revoked ? (
										<Badge variant="outline">Revoked</Badge>
									) : null}
								</div>
								<p className="text-muted-foreground text-xs">{grant.reason}</p>
								<p className="text-muted-foreground text-[11px]">
									{grant.grantedByName ?? 'Admin'} ·{' '}
									{formatDate(grant.grantedAt)}
								</p>
							</li>
						))}
					</ul>
				) : null}
			</CardContent>
		</Card>
	);
}

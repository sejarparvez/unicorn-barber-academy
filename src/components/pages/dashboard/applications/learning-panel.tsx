import { IconBook, IconClipboardList } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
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
import { formatDate } from '@/lib/format';
import {
	createCourseMaterial,
	type EnrollmentProgress,
	getEnrollmentProgress,
	getProgramLearning,
	type ProgramLearning,
	type ProgressStatusValue,
	setModuleProgress,
} from '@/server/admin/learning';

const STATUSES: ProgressStatusValue[] = [
	'not_started',
	'in_progress',
	'completed',
];

export function LearningPanel({
	enrollmentId,
	programId,
	programTitle,
}: {
	enrollmentId: string;
	programId: string;
	programTitle: string;
}) {
	const [learning, setLearning] = useState<ProgramLearning | null>(null);
	const [progress, setProgress] = useState<EnrollmentProgress | null>(null);
	const [title, setTitle] = useState('');
	const [url, setUrl] = useState('');
	const [type, setType] = useState<'link' | 'pdf' | 'video' | 'other'>('link');
	const [pending, setPending] = useState(false);

	const refresh = useCallback(async () => {
		const [learningData, progressData] = await Promise.all([
			getProgramLearning({ data: { programId } }),
			getEnrollmentProgress({ data: { enrollmentId } }),
		]);
		setLearning(learningData);
		setProgress(progressData);
	}, [programId, enrollmentId]);

	useEffect(() => {
		void refresh().catch(() => toast.error('Could not load learning data.'));
	}, [refresh]);

	async function saveModule(
		moduleId: string,
		status: ProgressStatusValue,
		score: number | null,
	) {
		setPending(true);
		try {
			await setModuleProgress({
				data: { enrollmentId, moduleId, status, score: score ?? undefined },
			});
			await refresh();
			toast.success('Progress saved.');
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not save progress.',
			);
		} finally {
			setPending(false);
		}
	}

	async function addMaterial() {
		setPending(true);
		try {
			await createCourseMaterial({
				data: { programId, title, url, type },
			});
			setTitle('');
			setUrl('');
			await refresh();
			toast.success('Material added.');
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not add material.',
			);
		} finally {
			setPending(false);
		}
	}

	const progressByModule = new Map(
		progress?.modules.map((module) => [module.id, module]) ?? [],
	);

	return (
		<div className="grid gap-6 lg:grid-cols-2">
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconClipboardList className="size-5 text-primary" stroke={1.75} />
						Module progress — {programTitle}
					</CardTitle>
				</CardHeader>
				<CardContent>
					{!learning || learning.modules.length === 0 ? (
						<p className="text-muted-foreground text-sm">No modules yet.</p>
					) : (
						<ul className="flex flex-col gap-3">
							{learning.modules.map((module) => {
								const saved = progressByModule.get(module.id);
								return (
									<ModuleRow
										key={module.id}
										moduleId={module.id}
										title={module.title}
										status={saved?.status ?? 'not_started'}
										score={saved?.score ?? null}
										pending={pending}
										onSave={saveModule}
									/>
								);
							})}
						</ul>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconBook className="size-5 text-primary" stroke={1.75} />
						Course materials
					</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<div className="flex flex-col gap-2 rounded-xl border border-border/70 p-3">
						<div className="flex flex-col gap-1">
							<Label htmlFor="material-title">Title</Label>
							<Input
								id="material-title"
								value={title}
								onChange={(event) => setTitle(event.target.value)}
								placeholder="e.g. Fade technique notes"
								className="h-11"
							/>
						</div>
						<div className="flex flex-col gap-1">
							<Label htmlFor="material-url">Link</Label>
							<Input
								id="material-url"
								type="url"
								value={url}
								onChange={(event) => setUrl(event.target.value)}
								placeholder="https://..."
								className="h-11"
							/>
						</div>
						<div className="flex flex-wrap items-end gap-2">
							<div className="flex flex-col gap-1">
								<Label htmlFor="material-type">Type</Label>
								<Select
									value={type}
									onValueChange={(value) => setType(value as typeof type)}
								>
									<SelectTrigger id="material-type" className="h-11 w-32">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{(['link', 'pdf', 'video', 'other'] as const).map(
											(item) => (
												<SelectItem key={item} value={item}>
													{item}
												</SelectItem>
											),
										)}
									</SelectContent>
								</Select>
							</div>
							<Button
								type="button"
								className="min-h-11"
								disabled={pending || !title.trim() || !url.trim()}
								onClick={() => void addMaterial()}
							>
								Add material
							</Button>
						</div>
					</div>

					{learning?.materials.length ? (
						<ul className="flex flex-col gap-2">
							{learning.materials.map((material) => (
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
									<p className="text-muted-foreground text-[11px]">
										Added {formatDate(material.createdAt)}
									</p>
								</li>
							))}
						</ul>
					) : (
						<p className="text-muted-foreground text-sm">No materials yet.</p>
					)}
				</CardContent>
			</Card>
		</div>
	);
}

function ModuleRow({
	moduleId,
	title,
	status,
	score,
	pending,
	onSave,
}: {
	moduleId: string;
	title: string;
	status: ProgressStatusValue;
	score: number | null;
	pending: boolean;
	onSave: (
		moduleId: string,
		status: ProgressStatusValue,
		score: number | null,
	) => Promise<void>;
}) {
	const [localStatus, setLocalStatus] = useState(status);
	const [localScore, setLocalScore] = useState(
		score === null ? '' : String(score),
	);

	return (
		<li className="rounded-lg border border-border/60 p-3">
			<p className="font-medium text-sm">{title}</p>
			<div className="mt-2 flex flex-wrap items-end gap-2">
				<div className="flex flex-col gap-1">
					<Label htmlFor={`status-${moduleId}`}>Status</Label>
					<Select
						value={localStatus}
						onValueChange={(value) =>
							setLocalStatus(value as ProgressStatusValue)
						}
					>
						<SelectTrigger id={`status-${moduleId}`} className="h-11 w-40">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{STATUSES.map((item) => (
								<SelectItem key={item} value={item}>
									{item.replace('_', ' ')}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="flex flex-col gap-1">
					<Label htmlFor={`score-${moduleId}`}>Score (optional)</Label>
					<Input
						id={`score-${moduleId}`}
						type="number"
						min={0}
						max={100}
						value={localScore}
						onChange={(event) => setLocalScore(event.target.value)}
						className="h-11 w-24"
					/>
				</div>
				<Button
					type="button"
					size="sm"
					className="min-h-11"
					disabled={pending}
					onClick={() =>
						void onSave(
							moduleId,
							localStatus,
							localScore.trim() ? Number(localScore) : null,
						)
					}
				>
					Save
				</Button>
			</div>
		</li>
	);
}

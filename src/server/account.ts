import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders } from '@tanstack/react-start/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { ensureSession } from '@/lib/auth.functions';
import { db } from '@/lib/db';

/** Only accept Cloudinary URLs from this account's own avatar folder. */
export const setAccountImage = createServerFn({ method: 'POST' })
	.validator((input: unknown) =>
		z.object({ image: z.string().trim().url() }).parse(input),
	)
	.handler(async ({ data }): Promise<{ image: string }> => {
		const session = await ensureSession();
		const url = new URL(data.image);
		const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();

		if (
			url.protocol !== 'https:' ||
			url.hostname !== 'res.cloudinary.com' ||
			!cloudName ||
			!url.pathname.startsWith(
				`/${cloudName}/image/upload/avatars/${session.user.id}`,
			)
		) {
			throw new Error('That image URL is not a valid academy avatar.');
		}

		await auth.api.updateUser({
			headers: getRequestHeaders(),
			body: { image: url.toString() },
		});

		return { image: url.toString() };
	});

export const getAccountSecurity = createServerFn({ method: 'GET' }).handler(
	async () => {
		const session = await ensureSession();

		const accounts = await db.account.findMany({
			where: { userId: session.user.id },
			select: { providerId: true },
		});

		const providers = [
			...new Set(accounts.map((account) => account.providerId)),
		];

		return {
			providers,
			hasPassword: providers.includes('credential'),
		};
	},
);

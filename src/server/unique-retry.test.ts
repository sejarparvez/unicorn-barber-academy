import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Prisma } from '../../prisma/generated/prisma/client';
import { withTransactionRetry, withUniqueRetry } from './unique-retry';

function conflict() {
	return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
		code: 'P2002',
		clientVersion: 'test',
	});
}

describe('withUniqueRetry', () => {
	it('returns the first successful create', async () => {
		let calls = 0;
		const result = await withUniqueRetry(
			async () => 'VALUE-1',
			async (value) => {
				calls += 1;
				return value;
			},
		);
		assert.equal(result, 'VALUE-1');
		assert.equal(calls, 1);
	});

	it('regenerates the value after a unique conflict', async () => {
		let generated = 0;
		const result = await withUniqueRetry(
			async () => `VALUE-${++generated}`,
			async (value) => {
				if (value === 'VALUE-1') {
					throw conflict();
				}
				return value;
			},
		);
		assert.equal(result, 'VALUE-2');
		assert.equal(generated, 2);
	});

	it('gives up after the configured attempts', async () => {
		await assert.rejects(
			withUniqueRetry(
				async () => 'VALUE',
				async () => {
					throw conflict();
				},
				2,
			),
		);
	});
});

describe('withTransactionRetry', () => {
	it('retries serialization failures', async () => {
		let calls = 0;
		const result = await withTransactionRetry(async () => {
			calls += 1;
			if (calls === 1) {
				throw new Prisma.PrismaClientKnownRequestError(
					'Serialization failure',
					{
						code: 'P2034',
						clientVersion: 'test',
					},
				);
			}
			return 'done';
		});
		assert.equal(result, 'done');
		assert.equal(calls, 2);
	});

	it('does not retry unrelated errors', async () => {
		let calls = 0;
		await assert.rejects(
			withTransactionRetry(async () => {
				calls += 1;
				throw new Error('Validation failed');
			}),
			/Validation failed/,
		);
		assert.equal(calls, 1);
	});
});

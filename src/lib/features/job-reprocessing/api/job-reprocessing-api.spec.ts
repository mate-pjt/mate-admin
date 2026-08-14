import { describe, expect, it, vi } from 'vitest';
import { reprocessJob } from './job-reprocessing-api';

describe('reprocessJob', () => {
	it('posts only to the public admin command endpoint', async () => {
		const fetcher = vi.fn(
			async () =>
				new Response(
					JSON.stringify({
						isSuccess: true,
						data: {
							processingJobId: 31,
							status: 'RECEIVED',
							auditEventId: 99,
							duplicate: false
						}
					}),
					{ status: 200 }
				)
		) as unknown as typeof fetch;

		await expect(reprocessJob(fetcher, '31', '원인 수정 후 재처리')).resolves.toEqual({
			jobId: '31',
			status: 'RECEIVED',
			auditEventId: '99',
			duplicate: false
		});

		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/nara/processing-jobs/31/reprocess',
			expect.objectContaining({ method: 'POST' })
		);
	});
});

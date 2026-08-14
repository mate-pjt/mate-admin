import { describe, expect, it, vi } from 'vitest';
import { approveAValueDefinition, getAValueReviewTargets } from './a-value-review-api';

function response(data: unknown): typeof fetch {
	return vi.fn(
		async () => new Response(JSON.stringify({ isSuccess: true, data }), { status: 200 })
	) as unknown as typeof fetch;
}

describe('A value review API', () => {
	it('uses the public admin path and normalizes identifiers', async () => {
		const fetcher = response([
			{
				definitionId: 9007199254740991,
				componentCode: null,
				sourceAmountField: 'sftyMngcst',
				componentName: null,
				reviewStatus: 'NEEDS_REVIEW',
				inclusionMode: null,
				sourceFlagField: null,
				effectiveFrom: null,
				effectiveTo: null,
				firstSeenAt: null,
				reprocessRequestId: 5,
				duplicate: false
			}
		]);

		const result = await getAValueReviewTargets(fetcher);
		expect(result[0]).toMatchObject({ id: '9007199254740991', reprocessRequestId: '5' });
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/nara/a-value-component-definitions?reviewStatus=NEEDS_REVIEW&limit=100',
			expect.anything()
		);
	});

	it('never sends an approvedBy field from the browser', async () => {
		const fetcher = response({
			definitionId: 1,
			componentCode: 'SAFETY_COST',
			sourceAmountField: 'sftyMngcst',
			componentName: '안전관리비',
			reviewStatus: 'APPROVED',
			inclusionMode: 'ALWAYS_WHEN_A_APPLIES',
			sourceFlagField: null,
			effectiveFrom: '2026-01-01T00:00:00+09:00',
			effectiveTo: null,
			firstSeenAt: null,
			reprocessRequestId: 2,
			duplicate: false
		});

		await approveAValueDefinition(fetcher, '1', {
			componentCode: 'SAFETY_COST',
			componentName: '안전관리비',
			inclusionMode: 'ALWAYS_WHEN_A_APPLIES',
			sourceFlagField: null,
			effectiveFrom: '2026-01-01T00:00:00+09:00',
			effectiveTo: null,
			officialSource: '조달청',
			officialVersion: null
		});

		const body = JSON.parse((fetcher as ReturnType<typeof vi.fn>).mock.calls[0][1].body as string);
		expect(body.approvedBy).toBeUndefined();
	});
});

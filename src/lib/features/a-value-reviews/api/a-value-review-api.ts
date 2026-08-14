import { getJson, postJson } from '$lib/api/http-client';
import type {
	AValueApproval,
	AValueReprocessResult,
	AValueReviewTarget
} from '../domain/a-value-review';

type Fetch = typeof fetch;
type Identifier = string | number;

const PATH = '/v1/admin/nara/a-value-component-definitions';

interface ReviewTargetDto extends Omit<AValueReviewTarget, 'id' | 'reprocessRequestId'> {
	definitionId: Identifier;
	reprocessRequestId: Identifier | null;
}

interface ReprocessResultDto extends Omit<
	AValueReprocessResult,
	'requestId' | 'lastSourcePayloadId'
> {
	requestId: Identifier;
	lastSourcePayloadId: Identifier | null;
}

const mapTarget = (dto: ReviewTargetDto): AValueReviewTarget => ({
	...dto,
	id: String(dto.definitionId),
	reprocessRequestId: dto.reprocessRequestId == null ? null : String(dto.reprocessRequestId)
});

export async function getAValueReviewTargets(fetcher: Fetch): Promise<AValueReviewTarget[]> {
	const query = new URLSearchParams({ reviewStatus: 'NEEDS_REVIEW', limit: '100' });
	const items = await getJson<ReviewTargetDto[]>(fetcher, PATH, query);
	return items.map(mapTarget);
}

export async function approveAValueDefinition(
	fetcher: Fetch,
	id: string,
	approval: AValueApproval
): Promise<AValueReviewTarget> {
	return mapTarget(
		await postJson<ReviewTargetDto>(fetcher, `${PATH}/${encodeURIComponent(id)}/approval`, approval)
	);
}

export async function rejectAValueDefinition(
	fetcher: Fetch,
	id: string,
	reason: string
): Promise<AValueReviewTarget> {
	return mapTarget(
		await postJson<ReviewTargetDto>(fetcher, `${PATH}/${encodeURIComponent(id)}/rejection`, {
			reason
		})
	);
}

export async function retryAValueReprocess(
	fetcher: Fetch,
	requestId: string,
	reason: string
): Promise<AValueReprocessResult> {
	const dto = await postJson<ReprocessResultDto>(
		fetcher,
		`${PATH}/reprocess-requests/${encodeURIComponent(requestId)}/retry`,
		{ reason }
	);
	return {
		...dto,
		requestId: String(dto.requestId),
		lastSourcePayloadId: dto.lastSourcePayloadId == null ? null : String(dto.lastSourcePayloadId)
	};
}

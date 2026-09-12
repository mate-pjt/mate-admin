import { getJson, postJson } from '$lib/api/http-client';
import type {
	RangeCreateInput,
	RangeDetailQuery,
	RangePageQuery,
	RangePreviewInput,
	RangeSelection
} from '../domain/range-collection';
import { RangeContractError, RangeInputError } from '../domain/range-collection-error';
import {
	isRangeId,
	isRangeRequestKey,
	normalizeRangeCreateInput,
	normalizeRangePreviewInput,
	normalizeRangeSelection
} from '../domain/range-collection-input';
import { serializeRangeDetailQuery, validateRangePage } from '../domain/range-collection-query';
import {
	parseRangePreview,
	parseRangeRequest,
	parseRangeRequestDetail,
	parseRangeRequestPage
} from './range-collection-parser';
import {
	toRangePreview,
	toRangeRequest,
	toRangeRequestDetail,
	toRangeRequestPage
} from './range-collection-mapper';

const REQUESTS = '/v1/admin/nara/range-collection-requests';
const PREVIEWS = '/v1/admin/nara/range-collection-previews';

/** 현재 입력과 응답 원선택이 같은지 확인한다. 서버 fingerprint를 클라이언트에서 복제하지 않는다. */
function checkSelection(actual: RangeSelection, expected: RangeSelection): void {
	if (
		JSON.stringify(normalizeRangeSelection(actual)) !==
		JSON.stringify(normalizeRangeSelection(expected))
	)
		throw new RangeContractError('normalizedSelection');
}
/** 사유 없는 preview POST를 한 번 보내고 전체 계획을 검증한다. 접수나 실행은 만들지 않는다. */
export async function previewRangeCollection(fetcher: typeof fetch, input: RangePreviewInput) {
	const body = normalizeRangePreviewInput(input);
	const dto = parseRangePreview(await postJson<unknown>(fetcher, PREVIEWS, body));
	checkSelection(dto.normalizedSelection, body.selection);
	if (dto.mode !== body.mode || dto.pageSize !== body.pageSize)
		throw new RangeContractError('preview.input');
	return toRangePreview(dto);
}
/** 같은 UUID와 수집 범위를 포함한 본문으로 한 번 접수한다. 다른 범위의 접수증은 불명확 복구 경로로 전달한다. */
export async function createRangeCollection(fetcher: typeof fetch, input: RangeCreateInput) {
	const body = normalizeRangeCreateInput(input);
	const dto = parseRangeRequest(await postJson<unknown>(fetcher, REQUESTS, body));
	checkSelection(dto.normalizedSelection, body.selection);
	if (
		dto.requestKey !== body.requestKey ||
		dto.mode !== body.mode ||
		dto.pageSize !== body.pageSize ||
		dto.collectionProfile !== (body.collectionProfile ?? 'LIST_ONLY') ||
		dto.reason !== body.reason ||
		dto.forceConfirmed !== body.forceConfirmed
	)
		throw new RangeContractError('request.input');
	return toRangeRequest(dto);
}
/** 접수 이력의 실제 페이지를 조회한다. 복구 UUID나 form 본문을 목록 query로 보내지 않는다. */
export async function getRangeRequests(
	fetcher: typeof fetch,
	query: RangePageQuery = { page: 0, size: 20 }
) {
	validateRangePage(query);
	const dto = parseRangeRequestPage(
		await getJson<unknown>(
			fetcher,
			REQUESTS,
			new URLSearchParams({ page: String(query.page), size: String(query.size) })
		)
	);
	if (dto.page !== query.page || dto.size !== query.size)
		throw new RangeContractError('requests.pagination');
	return toRangeRequestPage(dto);
}
/** 실제 요청 ID로 target·interval의 독립 페이지를 조회하며 응답이 다른 요청이면 표시하지 않는다. */
export async function getRangeRequestDetail(
	fetcher: typeof fetch,
	requestId: string,
	query: RangeDetailQuery = { targetPage: 0, targetSize: 20, intervalPage: 0, intervalSize: 20 }
) {
	if (!isRangeId(requestId)) throw new RangeInputError('requestId');
	const dto = parseRangeRequestDetail(
		await getJson<unknown>(fetcher, `${REQUESTS}/${requestId}`, serializeRangeDetailQuery(query))
	);
	if (
		dto.request.requestId !== requestId ||
		dto.targets.page !== query.targetPage ||
		dto.targets.size !== query.targetSize ||
		dto.intervals.page !== query.intervalPage ||
		dto.intervals.size !== query.intervalSize
	)
		throw new RangeContractError('detail.identity/pagination');
	return toRangeRequestDetail(dto);
}
/** 원래 UUID의 커밋 결과만 조회한다. 404를 실패로 확정하거나 없는 본문으로 다시 접수하지 않는다. */
export async function getRangeRequestByKey(fetcher: typeof fetch, key: string) {
	if (!isRangeRequestKey(key)) throw new RangeInputError('requestKey');
	const dto = parseRangeRequest(await getJson<unknown>(fetcher, `${REQUESTS}/by-key/${key}`));
	if (dto.requestKey !== key) throw new RangeContractError('request.requestKey');
	return toRangeRequest(dto);
}

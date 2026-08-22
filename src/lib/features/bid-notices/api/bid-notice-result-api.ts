import { getJson } from '$lib/api/http-client';
import type {
	BidNoticeResult,
	BidNoticeResultSection,
	BidResultParticipant,
	BidResultParticipantPage
} from '../domain/bid-notice-result';
import {
	assertParticipantResourceEcho,
	assertSelectedResultClassification
} from '../domain/bid-notice-classification-contract';

type Fetch = typeof fetch;
type Identifier = string | number;

interface ResultSectionDto extends Omit<BidNoticeResultSection, 'bidNoticeId' | 'results'> {
	bidNoticeId: Identifier;
	results: Array<
		Omit<BidNoticeResult, 'id' | 'rebid'> & {
			bidResultId: Identifier;
			rebid:
				| (Omit<NonNullable<BidNoticeResult['rebid']>, 'previousBidResultId'> & {
						previousBidResultId: Identifier;
				  })
				| null;
		}
	>;
}

interface ParticipantPageDto extends Omit<
	BidResultParticipantPage,
	'bidNoticeId' | 'bidResultId' | 'items'
> {
	bidNoticeId: Identifier;
	bidResultId: Identifier;
	participants: BidResultParticipant[];
}

/** 선택 상세은 해당 분류의 모든 회차를, 전체·모달은 모든 분류의 모든 회차를 요청한다. */
export async function getBidNoticeResults(
	fetcher: Fetch,
	id: string,
	bidClsfcNo: string | null = null
): Promise<BidNoticeResultSection> {
	const query = bidClsfcNo ? new URLSearchParams({ bidClsfcNo }) : undefined;
	const dto = await getJson<ResultSectionDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(id)}/bid-results`,
		query
	);
	const section: BidNoticeResultSection = {
		...dto,
		bidNoticeId: String(dto.bidNoticeId),
		results: dto.results.map(({ bidResultId, rebid, ...item }) => ({
			...item,
			id: String(bidResultId),
			rebid: rebid ? { ...rebid, previousBidResultId: String(rebid.previousBidResultId) } : null
		}))
	};
	assertSelectedResultClassification(
		bidClsfcNo,
		section.classificationStates.map(({ bidClsfcNo: rowIdentity }) => rowIdentity),
		section.results.map(({ bidClsfcNo: rowIdentity }) => rowIdentity)
	);
	return section;
}

/** 화면이 결과 소유권을 확인한 실제 회차 ID에 대해서만 참가업체 page를 요청한다. */
export async function getBidResultParticipants(
	fetcher: Fetch,
	bidNoticeId: string,
	bidResultId: string,
	pageNumber: number,
	size = 50
): Promise<BidResultParticipantPage> {
	const query = new URLSearchParams({ page: String(pageNumber), size: String(size) });
	const dto = await getJson<ParticipantPageDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(bidNoticeId)}/bid-results/${encodeURIComponent(bidResultId)}/participants`,
		query
	);
	const participantPage = {
		...dto,
		bidNoticeId: String(dto.bidNoticeId),
		bidResultId: String(dto.bidResultId),
		items: dto.participants
	};
	assertParticipantResourceEcho(
		bidNoticeId,
		bidResultId,
		participantPage.bidNoticeId,
		participantPage.bidResultId
	);
	return participantPage;
}

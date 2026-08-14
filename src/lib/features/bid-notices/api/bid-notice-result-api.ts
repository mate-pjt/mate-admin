import { getJson } from '$lib/api/http-client';
import type {
	BidNoticeResult,
	BidNoticeResultSection,
	BidResultParticipant,
	BidResultParticipantPage
} from '../domain/bid-notice-result';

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

export async function getBidNoticeResults(
	fetcher: Fetch,
	id: string
): Promise<BidNoticeResultSection> {
	const dto = await getJson<ResultSectionDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(id)}/bid-results`
	);
	return {
		...dto,
		bidNoticeId: String(dto.bidNoticeId),
		results: dto.results.map(({ bidResultId, rebid, ...item }) => ({
			...item,
			id: String(bidResultId),
			rebid: rebid ? { ...rebid, previousBidResultId: String(rebid.previousBidResultId) } : null
		}))
	};
}

export async function getBidResultParticipants(
	fetcher: Fetch,
	bidNoticeId: string,
	bidResultId: string,
	page: number,
	size = 50
): Promise<BidResultParticipantPage> {
	const query = new URLSearchParams({ page: String(page), size: String(size) });
	const dto = await getJson<ParticipantPageDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(bidNoticeId)}/bid-results/${encodeURIComponent(bidResultId)}/participants`,
		query
	);
	return {
		...dto,
		bidNoticeId: String(dto.bidNoticeId),
		bidResultId: String(dto.bidResultId),
		items: dto.participants
	};
}

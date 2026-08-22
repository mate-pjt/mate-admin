import type { BidNoticeBaseAmountSection } from './bid-notice-base-amount';
import type { BidNoticeClassificationContext } from './bid-notice';
import type {
	BidNoticeResult,
	BidNoticeResultSection,
	BidResultClassificationState
} from './bid-notice-result';
import type {
	BidNoticePurchaseItem,
	BidNoticePurchaseItemSection
} from './bid-notice-purchase-item';

export interface PurchaseItemClassificationGroup {
	bidClsfcNo: string;
	items: BidNoticePurchaseItem[];
	baseAmount: BidNoticeBaseAmountSection['items'][number] | null;
}

export interface BidResultClassificationSummary {
	bidClsfcNo: string;
	state: BidResultClassificationState | null;
	latestResult: BidNoticeResult | null;
}

export interface BidResultModalQueryState {
	bidResultId: string | null;
	statusModalOpen: boolean;
	modalOpen: boolean;
	invalid: boolean;
}

/** 빈 결과 ID를 modal로도 선택 상세로도 해석하지 않도록 모든 route·UI가 공유할 URL 상태를 만든다. */
export function parseBidResultModalQuery(
	searchParams: Pick<URLSearchParams, 'get' | 'has'>
): BidResultModalQueryState {
	const rawBidResultId = searchParams.get('bidResultId');
	const hasBidResultId = searchParams.has('bidResultId');
	const invalid = hasBidResultId && (rawBidResultId === null || rawBidResultId.trim().length === 0);
	const bidResultId = invalid ? null : rawBidResultId;
	const statusModalOpen = searchParams.get('resultModal') === 'open';
	return {
		bidResultId,
		statusModalOpen,
		modalOpen: !invalid && Boolean(bidResultId || statusModalOpen),
		invalid
	};
}

/** 실제 분류가 둘 이상일 때만 원본 공고명에 하위 공고 identity를 덧붙인다. */
export function bidNoticeDisplayName(
	noticeName: string,
	knownClassificationCount: number,
	bidClsfcNo: string | null
): string {
	return knownClassificationCount >= 2 && bidClsfcNo
		? `${noticeName} [${bidClsfcNo}분류]`
		: noticeName;
}

/**
 * 전체 분류 목록을 기준으로 구매품목 shell을 만들기 때문에 품목이 없는 분류도 사라지지 않는다.
 * 현재 페이지의 품목과 같은 분류의 기초금액만 연결해 그룹 머리에서 한 번 표시한다.
 */
export function groupPurchaseItemsByClassification(
	context: BidNoticeClassificationContext,
	section: BidNoticePurchaseItemSection | null,
	baseAmounts: BidNoticeBaseAmountSection | null
): PurchaseItemClassificationGroup[] {
	return context.classifications.map(({ bidClsfcNo }) => ({
		bidClsfcNo,
		items: section?.items.filter((item) => item.bidClsfcNo === bidClsfcNo) ?? [],
		baseAmount: baseAmounts?.items.find((item) => item.bidClsfcNo === bidClsfcNo) ?? null
	}));
}

/** Backend 정렬 계약을 검증한 결과 배열의 첫 회차만 대표 최신으로 사용한다. */
export function latestBidResult(results: BidNoticeResult[]): BidNoticeResult | null {
	return results[0] ?? null;
}

/**
 * 상세의 전체 분류 catalog를 기준으로 결과 요약을 만들어 결과가 없는 분류도 한 행으로 남긴다.
 * 분류 상태가 누락되면 notice 전체 상태로 추정하지 않고 null을 유지해 계약 누락을 드러낸다.
 */
export function buildBidResultClassificationSummaries(
	context: BidNoticeClassificationContext,
	section: BidNoticeResultSection
): BidResultClassificationSummary[] {
	return context.classifications.map(({ bidClsfcNo }) => ({
		bidClsfcNo,
		state: section.classificationStates.find((state) => state.bidClsfcNo === bidClsfcNo) ?? null,
		latestResult: latestBidResult(
			section.results.filter((result) => result.bidClsfcNo === bidClsfcNo)
		)
	}));
}

/**
 * 분류별 결과 응답이 상세 catalog의 모든 분류를 정확히 한 번 포함하는지 확인한다.
 * 누락·중복·알 수 없는 분류와 결과 유무/상태 모순을 일부 정상 화면으로 숨기지 않는다.
 */
export function assertBidResultClassificationContract(
	context: BidNoticeClassificationContext,
	section: BidNoticeResultSection,
	selectedBidClsfcNo: string | null
): void {
	const resultsAreOrdered = section.results.every((result, index, results) => {
		if (!/^\d+$/.test(result.bidClsfcNo) || !/^\d+$/.test(result.rbidNo)) return false;
		if (index === 0) return true;
		const previous = results[index - 1];
		if (!previous) return false;
		const classificationOrder = compareDecimalIdentity(previous.bidClsfcNo, result.bidClsfcNo);
		return (
			classificationOrder < 0 ||
			(classificationOrder === 0 && compareDecimalIdentity(previous.rbidNo, result.rbidNo) >= 0)
		);
	});
	if (context.scope === 'NOTICE') {
		if (section.classificationStates.length !== 0 || !resultsAreOrdered) {
			throw new Error('개찰결과 분류 상태 응답이 MAT-132 계약과 일치하지 않습니다.');
		}
		return;
	}
	const expectedIdentities = selectedBidClsfcNo
		? [selectedBidClsfcNo]
		: context.classifications.map(({ bidClsfcNo }) => bidClsfcNo);
	const stateIdentities = section.classificationStates.map(({ bidClsfcNo }) => bidClsfcNo);
	const stateIdentitiesMatch =
		stateIdentities.length === expectedIdentities.length &&
		new Set(stateIdentities).size === stateIdentities.length &&
		expectedIdentities.every((identity) => stateIdentities.includes(identity));
	const resultsMatch = section.results.every((result) =>
		expectedIdentities.includes(result.bidClsfcNo)
	);
	const completenessMatches = section.classificationStates.every((state) => {
		const hasResults = section.results.some((result) => result.bidClsfcNo === state.bidClsfcNo);
		return (state.completeness === 'RESULTS_AVAILABLE') === hasResults;
	});
	if (!stateIdentitiesMatch || !resultsMatch || !completenessMatches || !resultsAreOrdered) {
		throw new Error('개찰결과 분류 상태 응답이 MAT-132 계약과 일치하지 않습니다.');
	}
}

/** 실제 숫자 문자열은 자릿수와 사전순으로 비교해 JavaScript 정수 범위를 넘는 회차도 안전하게 정렬한다. */
function compareDecimalIdentity(left: string, right: string): number {
	const leftCanonical = /^\d+$/.test(left) ? left.replace(/^0+(?=\d)/, '') : null;
	const rightCanonical = /^\d+$/.test(right) ? right.replace(/^0+(?=\d)/, '') : null;
	if (leftCanonical === null) return rightCanonical === null ? 0 : -1;
	if (rightCanonical === null) return 1;
	if (leftCanonical.length !== rightCanonical.length) {
		return leftCanonical.length - rightCanonical.length;
	}
	return leftCanonical < rightCanonical ? -1 : leftCanonical > rightCanonical ? 1 : 0;
}

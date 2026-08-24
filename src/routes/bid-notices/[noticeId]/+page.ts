import { toLoadError, type LoadError } from '$lib/api/load-error';
import {
	getBidNoticeAuditEvents,
	getBidNoticeQualityIssues,
	getBidNoticeSourceTraces
} from '$lib/features/bid-notices/api/admin-bid-notice-api';
import { getBidNoticeAttachments } from '$lib/features/bid-notices/api/bid-notice-attachment-api';
import { getBidNoticeBaseAmounts } from '$lib/features/bid-notices/api/bid-notice-base-amount-api';
import { getBidNoticePurchaseItems } from '$lib/features/bid-notices/api/bid-notice-purchase-item-api';
import { getBidNoticeRelatedNotices } from '$lib/features/bid-notices/api/bid-notice-related-api';
import {
	getBidNoticeResults,
	getBidResultParticipants
} from '$lib/features/bid-notices/api/bid-notice-result-api';
import {
	assertBidResultClassificationContract,
	parseBidResultModalQuery
} from '$lib/features/bid-notices/domain/bid-notice-classification';
import {
	assertKnownClassificationRows,
	assertParticipantResultIdentity
} from '$lib/features/bid-notices/domain/bid-notice-classification-contract';
import type { BidNoticeRelatedSlice } from '$lib/features/bid-notices/domain/bid-notice-related';
import { assertBidNoticeRelatedSourceContract } from '$lib/features/bid-notices/domain/bid-notice-related';
import type { PageLoad } from './$types';

export type BidNoticeDetailTab =
	'overview' | 'recommendations' | 'purchase-items' | 'attachments' | 'bid-results' | 'operations';

const TAB_VALUES: BidNoticeDetailTab[] = [
	'overview',
	'recommendations',
	'purchase-items',
	'attachments',
	'bid-results',
	'operations'
];

export interface BidNoticeRelatedOutcome {
	section: BidNoticeRelatedSlice | null;
	error: LoadError | null;
}

function tabValue(value: string | null): BidNoticeDetailTab {
	return TAB_VALUES.includes(value as BidNoticeDetailTab)
		? (value as BidNoticeDetailTab)
		: 'overview';
}

function pageValue(value: string | null, size: number): number {
	if (!value || !/^\d+$/.test(value)) return 0;
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) && parsed * size <= 2_147_483_647 ? parsed : 0;
}

function sectionError(error: unknown, title: string): LoadError {
	return { ...toLoadError(error), title };
}

function safeListHref(rawValue: string | null, currentUrl: URL): string {
	if (!rawValue) return '/bid-notices';
	try {
		const target = new URL(rawValue, currentUrl.origin);
		return target.origin === currentUrl.origin && target.pathname === '/bid-notices'
			? `${target.pathname}${target.search}`
			: '/bid-notices';
	} catch {
		return '/bid-notices';
	}
}

/**
 * 현재 tab과 Backend가 확인한 선택 분류를 각 section 요청에 연결한다.
 * 결과 모달은 전체 분류 요약 위에 열리므로 modal query가 있으면 결과 section만 전체 범위로 조회한다.
 * 추천 탭의 관련공고는 별도 promise로 넘겨 탭 shell 표시를 막지 않는다.
 */
export const load: PageLoad = async ({ fetch, params, url, parent, depends }) => {
	const requestedTab = tabValue(url.searchParams.get('tab'));
	const parentData = await parent();
	const tab =
		requestedTab === 'purchase-items' &&
		parentData.notice?.header.bidType !== 'GOODS' &&
		parentData.notice?.header.bidType !== 'SERVICE'
			? 'overview'
			: requestedTab;
	const selectedBidClsfcNo = parentData.notice?.classificationContext.selectedBidClsfcNo ?? null;
	const shared = {
		tab,
		listHref: safeListHref(url.searchParams.get('returnTo'), url),
		baseAmounts: null,
		baseAmountsError: null,
		relatedNotices: null,
		purchaseItems: null,
		purchaseItemsError: null,
		attachments: null,
		attachmentsError: null,
		bidResults: null,
		bidResultsError: null,
		participants: null,
		participantsError: null,
		quality: null,
		qualityError: null,
		sourceTraces: null,
		sourceTracesError: null,
		auditEvents: null,
		auditEventsError: null
	};

	if (tab === 'overview') {
		depends('app:bid-notice:base-amounts');
		const baseAmountsRequest = getBidNoticeBaseAmounts(fetch, params.noticeId, selectedBidClsfcNo);
		const [baseAmountsResult] = await Promise.allSettled([baseAmountsRequest]);
		let baseAmounts = baseAmountsResult.status === 'fulfilled' ? baseAmountsResult.value : null;
		let baseAmountsError =
			baseAmountsResult.status === 'rejected'
				? sectionError(baseAmountsResult.reason, '기초금액을 불러오지 못했습니다.')
				: null;
		try {
			if (baseAmounts && parentData.notice?.classificationContext.scope === 'CLASSIFICATION') {
				assertKnownClassificationRows(
					parentData.notice.classificationContext.classifications.map(
						({ bidClsfcNo }) => bidClsfcNo
					),
					baseAmounts.items.map(({ bidClsfcNo }) => bidClsfcNo),
					'기초금액'
				);
			}
		} catch (error) {
			baseAmounts = null;
			baseAmountsError = sectionError(error, '기초금액을 불러오지 못했습니다.');
		}
		return { ...shared, baseAmounts, baseAmountsError };
	}

	if (tab === 'recommendations') {
		depends('app:bid-notice:related-notices');
		const relatedNotices = getBidNoticeRelatedNotices(fetch, params.noticeId, selectedBidClsfcNo)
			.then((section): BidNoticeRelatedOutcome => {
				if (parentData.notice) {
					assertBidNoticeRelatedSourceContract(parentData.notice.header.bidType, section);
				}
				return { section, error: null };
			})
			.catch((error): BidNoticeRelatedOutcome => ({
				section: null,
				error: sectionError(error, '관련 최근공고를 불러오지 못했습니다.')
			}));
		return { ...shared, relatedNotices };
	}

	if (tab === 'purchase-items') {
		depends('app:bid-notice:purchase-items');
		depends('app:bid-notice:base-amounts');
		const [purchaseResult, baseAmountResult] = await Promise.allSettled([
			getBidNoticePurchaseItems(
				fetch,
				params.noticeId,
				pageValue(url.searchParams.get('purchaseItemPage'), 50),
				50,
				selectedBidClsfcNo
			),
			getBidNoticeBaseAmounts(fetch, params.noticeId, selectedBidClsfcNo)
		]);
		let purchaseItems = purchaseResult.status === 'fulfilled' ? purchaseResult.value : null;
		let purchaseItemsError =
			purchaseResult.status === 'rejected'
				? sectionError(purchaseResult.reason, '구매품목을 불러오지 못했습니다.')
				: null;
		let baseAmounts = baseAmountResult.status === 'fulfilled' ? baseAmountResult.value : null;
		let baseAmountsError =
			baseAmountResult.status === 'rejected'
				? sectionError(baseAmountResult.reason, '분류별 기초금액을 불러오지 못했습니다.')
				: null;
		if (parentData.notice?.classificationContext.scope === 'CLASSIFICATION') {
			const knownBidClsfcNos = parentData.notice.classificationContext.classifications.map(
				({ bidClsfcNo }) => bidClsfcNo
			);
			try {
				if (purchaseItems) {
					assertKnownClassificationRows(
						knownBidClsfcNos,
						purchaseItems.items.map(({ bidClsfcNo }) => bidClsfcNo),
						'구매품목'
					);
				}
			} catch (error) {
				purchaseItems = null;
				purchaseItemsError = sectionError(error, '구매품목을 불러오지 못했습니다.');
			}
			try {
				if (baseAmounts) {
					assertKnownClassificationRows(
						knownBidClsfcNos,
						baseAmounts.items.map(({ bidClsfcNo }) => bidClsfcNo),
						'기초금액'
					);
				}
			} catch (error) {
				baseAmounts = null;
				baseAmountsError = sectionError(error, '분류별 기초금액을 불러오지 못했습니다.');
			}
		}
		return {
			...shared,
			purchaseItems,
			purchaseItemsError,
			baseAmounts,
			baseAmountsError
		};
	}

	if (tab === 'attachments') {
		depends('app:bid-notice:attachments');
		try {
			return { ...shared, attachments: await getBidNoticeAttachments(fetch, params.noticeId) };
		} catch (error) {
			return {
				...shared,
				attachmentsError: sectionError(error, '첨부파일을 불러오지 못했습니다.')
			};
		}
	}

	if (tab === 'bid-results') {
		depends('app:bid-notice:results');
		const modalQuery = parseBidResultModalQuery(url.searchParams);
		if (modalQuery.invalid) {
			return {
				...shared,
				bidResultsError: {
					status: 0,
					title: '개찰결과 주소를 확인할 수 없습니다.',
					description: '분류별 개찰·낙찰 목록에서 실제 회차를 다시 선택해 주세요.'
				}
			};
		}
		const bidResultId = modalQuery.bidResultId;
		const resultModalOpen = modalQuery.modalOpen;
		const modalBidClsfcNo = url.searchParams.get('bidClsfcNo');
		const modalClassificationIsKnown =
			modalBidClsfcNo !== null &&
			parentData.notice?.classificationContext.scope === 'CLASSIFICATION' &&
			parentData.notice.classificationContext.classifications.some(
				({ bidClsfcNo }) => bidClsfcNo === modalBidClsfcNo
			);
		if (resultModalOpen && !modalClassificationIsKnown) {
			return {
				...shared,
				bidResultsError: {
					status: 0,
					title: '결과 분류를 확인할 수 없습니다.',
					description: '현재 공고의 실제 분류에서 개찰·낙찰 결과를 다시 선택해 주세요.'
				}
			};
		}
		const resultScopeBidClsfcNo = resultModalOpen ? null : selectedBidClsfcNo;
		let resultsResult;
		try {
			resultsResult = await getBidNoticeResults(fetch, params.noticeId, resultScopeBidClsfcNo);
			if (parentData.notice) {
				assertBidResultClassificationContract(
					parentData.notice.classificationContext,
					resultsResult,
					resultScopeBidClsfcNo
				);
			}
		} catch (error) {
			return {
				...shared,
				bidResultsError: sectionError(error, '개찰·낙찰 결과를 불러오지 못했습니다.')
			};
		}

		let participants = null;
		let participantsError = null;
		if (bidResultId) {
			const selectedResult = resultsResult.results.find(
				(result) => result.id === bidResultId && result.bidClsfcNo === modalBidClsfcNo
			);
			if (selectedResult) {
				depends('app:bid-notice:participants');
				try {
					const participantPage = await getBidResultParticipants(
						fetch,
						params.noticeId,
						bidResultId,
						pageValue(url.searchParams.get('participantPage'), 50),
						50
					);
					assertParticipantResultIdentity(
						selectedResult.bidClsfcNo,
						selectedResult.rbidNo,
						participantPage.bidClsfcNo,
						participantPage.rbidNo
					);
					participants = participantPage;
				} catch (error) {
					participantsError = sectionError(error, '참여업체를 불러오지 못했습니다.');
				}
			} else {
				participantsError = {
					status: 0,
					title: '선택한 개찰결과를 확인할 수 없습니다.',
					description: '현재 공고 분류에 속한 실제 결과를 다시 선택해 주세요.'
				};
			}
		}
		return {
			...shared,
			bidResults: resultsResult,
			participants,
			participantsError
		};
	}

	if (tab === 'operations') {
		const [qualityResult, tracesResult, auditResult] = await Promise.allSettled([
			getBidNoticeQualityIssues(fetch, params.noticeId),
			getBidNoticeSourceTraces(
				fetch,
				params.noticeId,
				pageValue(url.searchParams.get('sourceTracePage'), 20),
				20
			),
			getBidNoticeAuditEvents(
				fetch,
				params.noticeId,
				pageValue(url.searchParams.get('auditEventPage'), 20),
				20
			)
		]);
		return {
			...shared,
			quality: qualityResult.status === 'fulfilled' ? qualityResult.value : null,
			qualityError:
				qualityResult.status === 'rejected'
					? sectionError(qualityResult.reason, '품질 이슈를 불러오지 못했습니다.')
					: null,
			sourceTraces: tracesResult.status === 'fulfilled' ? tracesResult.value : null,
			sourceTracesError:
				tracesResult.status === 'rejected'
					? sectionError(tracesResult.reason, '수집 trace를 불러오지 못했습니다.')
					: null,
			auditEvents: auditResult.status === 'fulfilled' ? auditResult.value : null,
			auditEventsError:
				auditResult.status === 'rejected'
					? sectionError(auditResult.reason, '감사 기록을 불러오지 못했습니다.')
					: null
		};
	}

	return shared;
};

import { toLoadError, type LoadError } from '$lib/api/load-error';
import {
	getBidNoticeAuditEvents,
	getBidNoticeQualityIssues,
	getBidNoticeSourceTraces
} from '$lib/features/bid-notices/api/admin-bid-notice-api';
import { getBidNoticeAttachments } from '$lib/features/bid-notices/api/bid-notice-attachment-api';
import { getBidNoticePurchaseItems } from '$lib/features/bid-notices/api/bid-notice-purchase-item-api';
import {
	getBidNoticeResults,
	getBidResultParticipants
} from '$lib/features/bid-notices/api/bid-notice-result-api';
import type { PageLoad } from './$types';

export type BidNoticeDetailTab =
	'overview' | 'purchase-items' | 'attachments' | 'bid-results' | 'operations';

const TAB_VALUES: BidNoticeDetailTab[] = [
	'overview',
	'purchase-items',
	'attachments',
	'bid-results',
	'operations'
];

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

export const load: PageLoad = async ({ fetch, params, url, parent }) => {
	const requestedTab = tabValue(url.searchParams.get('tab'));
	const parentData = await parent();
	const tab =
		requestedTab === 'purchase-items' && parentData.notice?.header.bidType !== 'GOODS'
			? 'overview'
			: requestedTab;
	const shared = {
		tab,
		listHref: safeListHref(url.searchParams.get('returnTo'), url),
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

	if (tab === 'purchase-items') {
		try {
			return {
				...shared,
				purchaseItems: await getBidNoticePurchaseItems(
					fetch,
					params.noticeId,
					pageValue(url.searchParams.get('purchaseItemPage'), 50),
					50
				)
			};
		} catch (error) {
			return {
				...shared,
				purchaseItemsError: sectionError(error, '구매품목을 불러오지 못했습니다.')
			};
		}
	}

	if (tab === 'attachments') {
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
		const bidResultId = url.searchParams.get('bidResultId');
		const [resultsResult, participantsResult] = await Promise.allSettled([
			getBidNoticeResults(fetch, params.noticeId),
			bidResultId
				? getBidResultParticipants(
						fetch,
						params.noticeId,
						bidResultId,
						pageValue(url.searchParams.get('participantPage'), 50),
						50
					)
				: Promise.resolve(null)
		]);
		return {
			...shared,
			bidResults: resultsResult.status === 'fulfilled' ? resultsResult.value : null,
			bidResultsError:
				resultsResult.status === 'rejected'
					? sectionError(resultsResult.reason, '개찰·낙찰 결과를 불러오지 못했습니다.')
					: null,
			participants: participantsResult.status === 'fulfilled' ? participantsResult.value : null,
			participantsError:
				participantsResult.status === 'rejected'
					? sectionError(participantsResult.reason, '참여업체를 불러오지 못했습니다.')
					: null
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

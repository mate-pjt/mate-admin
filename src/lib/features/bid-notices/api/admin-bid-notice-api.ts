import { getJson, postJson } from '$lib/api/http-client';
import type { AdminBidNoticeSummary, BidNoticePage } from '../domain/bid-notice';
import type {
	BidNoticeAdminAction,
	BidNoticeAuditEvent,
	BidNoticeCommandAccepted,
	BidNoticeManagementSummary,
	BidNoticeQualityIssues,
	BidNoticeSourceTrace,
	PageResult
} from '../domain/admin-bid-notice';
import { buildAdminBidNoticeApiParams, type BidNoticeQuery } from '../domain/bid-notice-query';
import { requestBidNoticePurchaseItemCollection } from './bid-notice-purchase-item-api';
import { toBidNoticeIdNumber } from './bid-notice-id';
import {
	mapAdminBidNoticePage,
	mapAuditEventPage,
	mapCommandAccepted,
	mapManagement,
	mapQuality,
	mapSourceTracePage,
	type AdminBidNoticePageDto,
	type AuditEventPageDto,
	type CommandAcceptedDto,
	type ManagementDto,
	type QualityDto,
	type SourceTracePageDto
} from './admin-bid-notice-mapper';

type Fetch = typeof fetch;
const ADMIN_BID_NOTICES_PATH = '/v1/admin/bid-notices';

export async function getAdminBidNotices(
	fetcher: Fetch,
	query: BidNoticeQuery
): Promise<BidNoticePage<AdminBidNoticeSummary>> {
	const dto = await getJson<AdminBidNoticePageDto>(
		fetcher,
		ADMIN_BID_NOTICES_PATH,
		buildAdminBidNoticeApiParams(query)
	);
	return mapAdminBidNoticePage(dto);
}

export async function getBidNoticeManagement(
	fetcher: Fetch,
	id: string
): Promise<BidNoticeManagementSummary> {
	const dto = await getJson<ManagementDto>(
		fetcher,
		`${ADMIN_BID_NOTICES_PATH}/${encodeURIComponent(id)}/management-summary`
	);
	return mapManagement(dto);
}

export async function getBidNoticeQualityIssues(
	fetcher: Fetch,
	id: string
): Promise<BidNoticeQualityIssues> {
	return mapQuality(
		await getJson<QualityDto>(
			fetcher,
			`${ADMIN_BID_NOTICES_PATH}/${encodeURIComponent(id)}/quality-issues`
		)
	);
}

export async function getBidNoticeSourceTraces(
	fetcher: Fetch,
	id: string,
	page: number,
	size = 20
): Promise<PageResult<BidNoticeSourceTrace>> {
	const query = new URLSearchParams({ page: String(page), size: String(size) });
	return mapSourceTracePage(
		await getJson<SourceTracePageDto>(
			fetcher,
			`${ADMIN_BID_NOTICES_PATH}/${encodeURIComponent(id)}/source-traces`,
			query
		)
	);
}

export async function getBidNoticeAuditEvents(
	fetcher: Fetch,
	id: string,
	page: number,
	size = 20
): Promise<PageResult<BidNoticeAuditEvent>> {
	const query = new URLSearchParams({ page: String(page), size: String(size) });
	return mapAuditEventPage(
		await getJson<AuditEventPageDto>(
			fetcher,
			`${ADMIN_BID_NOTICES_PATH}/${encodeURIComponent(id)}/audit-events`,
			query
		)
	);
}

export async function requestBidNoticeCommand(
	fetcher: Fetch,
	id: string,
	action: BidNoticeAdminAction,
	idempotencyKey: string
): Promise<BidNoticeCommandAccepted> {
	const numericId = toBidNoticeIdNumber(id);
	if (action === 'RECOLLECT_PURCHASE_ITEMS') {
		return mapCommandAccepted(
			action,
			await requestBidNoticePurchaseItemCollection(fetcher, id, idempotencyKey)
		);
	}

	const dto = await postJson<CommandAcceptedDto>(
		fetcher,
		'/v1/admin/nara/base-amount-collection-requests',
		{
			idempotencyKey,
			bidNoticeId: numericId,
			targetType: action === 'RECOLLECT_BASE_AMOUNT' ? 'BASE_AMOUNT' : 'A_VALUE'
		}
	);
	return mapCommandAccepted(action, dto);
}

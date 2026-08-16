import type { AdminBidNoticeSummary, BidNoticePage } from '../domain/bid-notice';
import type {
	BidNoticeAuditEvent,
	BidNoticeCommandAccepted,
	AdminBidNoticeListManagementSummary,
	BidNoticeManagementSummary,
	BidNoticeQualityIssues,
	BidNoticeSourceTrace,
	PageResult
} from '../domain/admin-bid-notice';
import { mapBidNoticeSummary, type BidNoticeSummaryDto } from './bid-notice-mapper';

type Identifier = string | number;

export interface ManagementDto extends Omit<
	BidNoticeManagementSummary,
	'bidNoticeId' | 'latestCollectionRunId'
> {
	bidNoticeId?: Identifier;
	latestCollectionRunId: Identifier | null;
}

export interface ListManagementDto extends Omit<
	AdminBidNoticeListManagementSummary,
	'bidNoticeId' | 'latestCollectionRunId'
> {
	bidNoticeId?: Identifier;
	latestCollectionRunId: Identifier | null;
}

export interface AdminBidNoticePageDto extends Omit<BidNoticePage, 'items'> {
	items: Array<{ notice: BidNoticeSummaryDto; management: ListManagementDto }>;
}

function mapListManagement(dto: ListManagementDto): AdminBidNoticeListManagementSummary {
	return {
		...dto,
		bidNoticeId: dto.bidNoticeId == null ? undefined : String(dto.bidNoticeId),
		latestCollectionRunId:
			dto.latestCollectionRunId == null ? null : String(dto.latestCollectionRunId)
	};
}

export interface QualityDto extends Omit<BidNoticeQualityIssues, 'bidNoticeId'> {
	bidNoticeId: Identifier;
}

export interface SourceTracePageDto extends Omit<PageResult<BidNoticeSourceTrace>, 'items'> {
	items: Array<
		Omit<
			BidNoticeSourceTrace,
			'key' | 'sourcePayloadId' | 'processingJobId' | 'collectionRunId'
		> & {
			sourcePayloadId: Identifier;
			processingJobId: Identifier;
			collectionRunId: Identifier | null;
		}
	>;
}

export interface AuditEventPageDto extends Omit<PageResult<BidNoticeAuditEvent>, 'items'> {
	items: Array<
		Omit<BidNoticeAuditEvent, 'id' | 'targetId' | 'actorOperatorId'> & {
			id: Identifier;
			targetId: Identifier;
			actorOperatorId: Identifier | null;
		}
	>;
}

export interface CommandAcceptedDto {
	requestId: Identifier;
	manualExecutionId: string;
	status: string;
	collectionRunId: Identifier;
	collectionTargetId?: Identifier;
	duplicate: boolean;
}

export function mapManagement(dto: ManagementDto): BidNoticeManagementSummary {
	return {
		...dto,
		bidNoticeId: dto.bidNoticeId == null ? undefined : String(dto.bidNoticeId),
		latestCollectionRunId:
			dto.latestCollectionRunId == null ? null : String(dto.latestCollectionRunId)
	};
}

export function mapAdminBidNoticePage(
	dto: AdminBidNoticePageDto
): BidNoticePage<AdminBidNoticeSummary> {
	return {
		...dto,
		items: dto.items.map((item) => ({
			notice: mapBidNoticeSummary(item.notice),
			representativeIndustry: item.notice.representativeIndustry,
			industryCount: item.notice.industryCount,
			management: mapListManagement(item.management)
		}))
	};
}

export function mapQuality(dto: QualityDto): BidNoticeQualityIssues {
	return { ...dto, bidNoticeId: String(dto.bidNoticeId) };
}

export function mapSourceTracePage(dto: SourceTracePageDto): PageResult<BidNoticeSourceTrace> {
	return {
		...dto,
		items: dto.items.map((item) => ({
			...item,
			key: `${item.processingJobId}:${item.sourcePayloadId}`,
			sourcePayloadId: String(item.sourcePayloadId),
			processingJobId: String(item.processingJobId),
			collectionRunId: item.collectionRunId == null ? null : String(item.collectionRunId)
		}))
	};
}

export function mapAuditEventPage(dto: AuditEventPageDto): PageResult<BidNoticeAuditEvent> {
	return {
		...dto,
		items: dto.items.map((item) => ({
			...item,
			id: String(item.id),
			targetId: String(item.targetId),
			actorOperatorId: item.actorOperatorId == null ? null : String(item.actorOperatorId)
		}))
	};
}

export function mapCommandAccepted(
	action: BidNoticeCommandAccepted['action'],
	dto: CommandAcceptedDto
): BidNoticeCommandAccepted {
	return {
		action,
		requestId: String(dto.requestId),
		manualExecutionId: dto.manualExecutionId,
		status: dto.status,
		collectionRunId: String(dto.collectionRunId),
		collectionTargetId: dto.collectionTargetId == null ? null : String(dto.collectionTargetId),
		duplicate: dto.duplicate
	};
}

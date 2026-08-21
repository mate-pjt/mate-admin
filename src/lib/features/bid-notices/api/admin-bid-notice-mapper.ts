import type { AdminBidNoticeSummary, BidNoticePage } from '../domain/bid-notice';
import type {
	BidNoticeAuditEvent,
	BidNoticeCommandAccepted,
	AdminBidNoticeListRow,
	AdminBidNoticeListRowContractIssue,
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
	items: Array<{
		notice: BidNoticeSummaryDto;
		row: Omit<AdminBidNoticeListRow, 'key' | 'contractIssue'>;
		management: ListManagementDto;
	}>;
}

function mapListManagement(dto: ListManagementDto): AdminBidNoticeListManagementSummary {
	return {
		...dto,
		bidNoticeId: dto.bidNoticeId == null ? undefined : String(dto.bidNoticeId),
		latestCollectionRunId:
			dto.latestCollectionRunId == null ? null : String(dto.latestCollectionRunId)
	};
}

/** MAT-129가 보장하는 변환 없는 ASCII 양의 십진 classification identity인지 판별한다. */
function isCanonicalClassificationIdentity(value: string | null): value is string {
	return value !== null && /^[1-9][0-9]{0,49}$/.test(value);
}

/** Backend 행 불변식을 검증하고 계약 위반 중복도 렌더링 가능한 고유 identity를 만든다. */
function mapListRow(
	noticeId: string,
	dto: AdminBidNoticePageDto['items'][number]['row'],
	management: AdminBidNoticeListManagementSummary,
	keyOccurrences: Map<string, number>
): AdminBidNoticeListRow {
	const bidClsfcNo = dto.bidClsfcNo;
	const compositeKey = `${noticeId}:${bidClsfcNo ?? 'NOTICE'}`;
	const occurrence = (keyOccurrences.get(compositeKey) ?? 0) + 1;
	keyOccurrences.set(compositeKey, occurrence);
	const key = occurrence === 1 ? compositeKey : `${compositeKey}:DUPLICATE:${occurrence}`;
	let contractIssue: AdminBidNoticeListRowContractIssue | null = null;

	if (
		(dto.kind === 'NOTICE' && bidClsfcNo !== null) ||
		(dto.kind === 'CLASSIFICATION' && !isCanonicalClassificationIdentity(bidClsfcNo))
	) {
		contractIssue = 'INVALID_IDENTITY';
	} else if (
		!Number.isSafeInteger(dto.knownClassificationCount) ||
		dto.knownClassificationCount < 0 ||
		(dto.kind === 'NOTICE' && dto.knownClassificationCount !== 0) ||
		(dto.kind === 'CLASSIFICATION' && dto.knownClassificationCount < 1)
	) {
		contractIssue = 'INVALID_CLASSIFICATION_COUNT';
	} else if (dto.knownClassificationCount !== management.knownClassificationCount) {
		contractIssue = 'INCONSISTENT_COUNT';
	} else if (
		(dto.baseAmountAvailability === 'PROVIDED') !==
		(dto.baseAmount != null && Number.isSafeInteger(dto.baseAmount) && dto.baseAmount >= 0)
	) {
		contractIssue = 'INVALID_BASE_AMOUNT';
	} else if (occurrence > 1) {
		contractIssue = 'DUPLICATE_KEY';
	}

	return { ...dto, bidClsfcNo, key, contractIssue };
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

/** 펼쳐진 Backend item 순서와 pagination metadata를 유지한 채 Admin 행 domain으로 변환한다. */
export function mapAdminBidNoticePage(
	dto: AdminBidNoticePageDto
): BidNoticePage<AdminBidNoticeSummary> {
	const keyOccurrences = new Map<string, number>();
	return {
		...dto,
		items: dto.items.map((item) => {
			const notice = mapBidNoticeSummary(item.notice);
			const management = mapListManagement(item.management);
			return {
				notice,
				row: mapListRow(notice.id, item.row, management, keyOccurrences),
				representativeIndustry: item.notice.representativeIndustry,
				industryCount: item.notice.industryCount,
				management
			};
		})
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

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
	'bidNoticeId' | 'latestCollectionRunId' | 'userPublished'
> {
	bidNoticeId?: Identifier;
	latestCollectionRunId: Identifier | null;
	userPublished: unknown;
}

export interface ListManagementDto extends Omit<
	AdminBidNoticeListManagementSummary,
	'bidNoticeId' | 'latestCollectionRunId' | 'userPublished'
> {
	bidNoticeId?: Identifier;
	latestCollectionRunId: Identifier | null;
	userPublished: unknown;
}

export interface AdminBidNoticePageDto extends Omit<BidNoticePage, 'items'> {
	items: Array<{
		notice: BidNoticeSummaryDto;
		row: Omit<AdminBidNoticeListRow, 'key' | 'contractIssue'>;
		management: ListManagementDto;
	}>;
}

/** 목록 응답의 사용자 공개 여부를 확인하고 숫자 식별자를 화면에서 안전하게 다룰 문자열로 바꾼다. */
function mapListManagement(dto: ListManagementDto): AdminBidNoticeListManagementSummary {
	return {
		...dto,
		userPublished: requireUserPublished(dto.userPublished),
		bidNoticeId: dto.bidNoticeId == null ? undefined : String(dto.bidNoticeId),
		latestCollectionRunId:
			dto.latestCollectionRunId == null ? null : String(dto.latestCollectionRunId)
	};
}

/** 사용자 공개 여부는 서버가 명시한 참·거짓 값만 받으며, 누락된 값도 잘못된 응답으로 처리한다. */
function requireUserPublished(value: unknown): boolean {
	if (typeof value !== 'boolean') {
		throw new Error('공고 사용자 공개 여부 응답이 올바르지 않습니다.');
	}
	return value;
}

/** 분류 번호는 문자열 0 또는 앞자리 0 없는 1~50자리 양의 정수로 받는다. */
function isCanonicalClassificationIdentity(value: string | null): value is string {
	return value !== null && /^(?:0|[1-9][0-9]{0,49})$/.test(value);
}

/** 공고와 분류 정보가 서로 맞는지 확인하고, 중복 행도 화면에서 구분할 수 있는 키를 만든다. */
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

/**
 * 상세 관리 응답에 사용자 공개 여부가 참·거짓으로 명시됐는지 확인하고 화면용 값으로 바꾼다.
 *
 * @param dto 서버가 돌려준 공고 상세 관리 정보
 * @returns 공고 ID와 최근 수집 실행 ID를 문자열로 통일한 관리자 화면용 정보
 * @throws 사용자 공개 여부가 누락됐거나 참·거짓이 아닌 경우 응답 오류
 */
export function mapManagement(dto: ManagementDto): BidNoticeManagementSummary {
	return {
		...dto,
		userPublished: requireUserPublished(dto.userPublished),
		bidNoticeId: dto.bidNoticeId == null ? undefined : String(dto.bidNoticeId),
		latestCollectionRunId:
			dto.latestCollectionRunId == null ? null : String(dto.latestCollectionRunId)
	};
}

/**
 * 서버가 보낸 행 순서와 페이지 정보를 유지하면서 각 공고의 사용자 공개 여부를 확인한다.
 *
 * @param dto 공고 기본 정보, 분류별 표시 행과 관리자 상태를 담은 목록 응답
 * @returns 공고와 분류의 연결 관계 및 공개 여부를 확인한 관리자 목록
 * @throws 사용자 공개 여부가 누락됐거나 참·거짓이 아닌 경우 응답 오류
 */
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

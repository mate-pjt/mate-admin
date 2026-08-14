import type {
	AValueAcquisitionStatus,
	BaseAmountPublicationStatus,
	BidNoticeDataQualityStatus,
	BidNoticeStatus,
	BidType,
	ContractMethod,
	EnrichmentStatus,
	RegionMappingStatus
} from './bid-notice';
import type {
	BidNoticeAdminAction,
	BidNoticeAuditResult,
	BidNoticeCollectionOperation,
	BidNoticeQualitySeverity
} from './admin-bid-notice';
import type { StatusTone } from '$lib/ui/status-badge/status-tone';

export function bidTypeLabel(value: BidType): string {
	return {
		CONSTRUCTION: '공사',
		SERVICE: '용역',
		GOODS: '물품'
	}[value];
}

/** 현재 자동 기초금액·A값 수집 범위는 공사 공고다. */
export function isBaseAmountCollectionTarget(value: BidType): boolean {
	return value === 'CONSTRUCTION';
}

/** 구매품목 API는 물품 공고에만 의미가 있다. */
export function isPurchaseItemCollectionTarget(value: BidType): boolean {
	return value === 'GOODS';
}

export function contractMethodLabel(value: ContractMethod): string {
	return {
		GENERAL: '일반경쟁',
		LIMITED: '제한경쟁',
		NOMINATION: '지명경쟁',
		PRIVATE: '수의계약'
	}[value];
}

export function bidNoticeStatusLabel(value: BidNoticeStatus): string {
	return {
		NORMAL: '일반',
		MODIFIED: '변경',
		CANCELLED: '취소',
		REBID: '재입찰'
	}[value];
}

export function enrichmentStatusLabel(value: EnrichmentStatus): string {
	return {
		UNKNOWN: '수집 전',
		HAS_ROWS: '수집 완료',
		NO_ROWS: '제한 없음',
		FETCH_FAILED: '수집 실패'
	}[value];
}

export function baseAmountStatusLabel(value: BaseAmountPublicationStatus): string {
	return {
		UNCHECKED: '기초금액 확인 전',
		PUBLISHED: '기초금액 공개',
		RECHECK_EXHAUSTED: '기초금액 재확인 실패'
	}[value];
}

export function baseAmountStatusTone(value: BaseAmountPublicationStatus): StatusTone {
	return {
		UNCHECKED: 'neutral',
		PUBLISHED: 'success',
		RECHECK_EXHAUSTED: 'danger'
	}[value] as StatusTone;
}

export function missingBasePriceLabel(value: BaseAmountPublicationStatus): string {
	return {
		UNCHECKED: '기초금액 확인 전',
		PUBLISHED: '기초금액 값 누락',
		RECHECK_EXHAUSTED: '기초금액 재확인 실패'
	}[value];
}

export function aValueStatusLabel(value: AValueAcquisitionStatus): string {
	return {
		WAITING_BASE_AMOUNT: 'A값 기초금액 대기',
		APPLICABILITY_UNKNOWN: 'A값 적용 여부 미확정',
		NOT_APPLICABLE: 'A값 비대상',
		PUBLISHED: 'A값 획득',
		RECONCILIATION_REQUIRED: 'A값 검토 필요',
		RECHECK_EXHAUSTED: 'A값 재확인 실패'
	}[value];
}

export function aValueStatusTone(value: AValueAcquisitionStatus): StatusTone {
	return {
		WAITING_BASE_AMOUNT: 'neutral',
		APPLICABILITY_UNKNOWN: 'warning',
		NOT_APPLICABLE: 'neutral',
		PUBLISHED: 'success',
		RECONCILIATION_REQUIRED: 'warning',
		RECHECK_EXHAUSTED: 'danger'
	}[value] as StatusTone;
}

export function regionMappingStatusLabel(value: RegionMappingStatus): string {
	return {
		MATCHED_EXACT: '정확히 매핑',
		MATCHED_BY_NORMALIZATION: '정규화 매핑',
		MATCHED_BY_ALIAS: '별칭 매핑',
		NEEDS_REVIEW: '매핑 검토 필요',
		UNMATCHED: '매핑 실패'
	}[value];
}

export function regionMappingStatusTone(value: RegionMappingStatus): StatusTone {
	return {
		MATCHED_EXACT: 'success',
		MATCHED_BY_NORMALIZATION: 'info',
		MATCHED_BY_ALIAS: 'info',
		NEEDS_REVIEW: 'warning',
		UNMATCHED: 'danger'
	}[value] as StatusTone;
}

export function bidNoticeDataQualityLabel(value: BidNoticeDataQualityStatus): string {
	return {
		HEALTHY: '데이터 정상',
		ACTION_REQUIRED: '조치 필요',
		INCOMPLETE: '정보 미완성',
		COLLECTION_FAILED: '수집 실패'
	}[value];
}

export function bidNoticeDataQualityTone(value: BidNoticeDataQualityStatus): StatusTone {
	return {
		HEALTHY: 'success',
		ACTION_REQUIRED: 'warning',
		INCOMPLETE: 'warning',
		COLLECTION_FAILED: 'danger'
	}[value] as StatusTone;
}

export function bidNoticeAdminActionLabel(value: BidNoticeAdminAction): string {
	return {
		RECOLLECT_PURCHASE_ITEMS: '구매품목 재수집',
		RECOLLECT_BASE_AMOUNT: '기초금액 재수집',
		RECOLLECT_A_VALUE: 'A값 재수집'
	}[value];
}

export function bidNoticeAuditResultLabel(value: BidNoticeAuditResult): string {
	return { ACCEPTED: '접수', COMPLETED: '완료', FAILED: '실패' }[value];
}

export function bidNoticeAuditResultTone(value: BidNoticeAuditResult): StatusTone {
	return value === 'COMPLETED' ? 'success' : value === 'FAILED' ? 'danger' : 'info';
}

export function bidNoticeQualitySeverityTone(value: BidNoticeQualitySeverity): StatusTone {
	return value === 'ERROR' ? 'danger' : value === 'WARNING' ? 'warning' : 'info';
}

export function bidNoticeCollectionOperationLabel(value: BidNoticeCollectionOperation): string {
	return {
		BID_NOTICE_LIST: '공고 목록',
		LICENSE_LIMIT: '면허 제한',
		PARTICIPATION_REGION: '참가 지역',
		BASE_AMOUNT: '기초금액',
		PURCHASE_ITEM: '구매품목',
		BID_RESULT: '개찰·낙찰'
	}[value];
}

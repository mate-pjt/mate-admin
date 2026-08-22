import type {
	AValueAcquisitionStatus,
	BaseAmountPublicationStatus,
	BidNoticeDataQualityStatus,
	BidResultCompleteness,
	BidNoticeStatus,
	BidType,
	ContractMethod,
	EnrichmentStatus,
	JointSupplyAgreementReceipt,
	JointSupplyAgreementReceiptType,
	MetadataAvailability,
	OptionalBooleanFact,
	BidNoticeEligibility,
	RegionalMandatoryJointContractStatus,
	RegionMappingStatus,
	SectionCollectionReasonCode,
	SectionCollectionState,
	SectionCollectionStatus,
	SectionFreshness,
	ValueAvailability
} from './bid-notice';
import type {
	AdminBidNoticeListManagementSummary,
	AdminBidNoticeListRow,
	BidNoticeAdminAction,
	BidNoticeAuditResult,
	BidNoticeCollectionOperation,
	BidNoticeQualitySeverity
} from './admin-bid-notice';
import type {
	AmountPresence,
	AmountType,
	BidNoticeDateType,
	BidNoticeScheduleStatus,
	BidNoticeSort,
	DataQualityFlag,
	EligibilityFlag,
	QuickFilter
} from './bid-notice-query';
import type { BidNoticeResultStatus } from './bid-notice-result';
import type { StatusTone } from '$lib/ui/status-badge/status-tone';

export function sourceValueLabel<T>(
	value: T | null | undefined,
	format: (provided: T) => string = String
): string {
	return value == null ? '원천 미제공' : format(value);
}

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

/** 구매품목 API는 분류 identity를 가진 물품·용역 공고에 의미가 있다. */
export function isPurchaseItemCollectionTarget(value: BidType): boolean {
	return value === 'GOODS' || value === 'SERVICE';
}

export function contractMethodLabel(value: ContractMethod): string {
	return {
		GENERAL: '일반경쟁',
		LIMITED: '제한경쟁',
		NOMINATION: '지명경쟁',
		PRIVATE: '수의계약'
	}[value];
}

export function eligibilityFlagLabel(value: EligibilityFlag): string {
	return {
		LOCAL_RESTRICTED: '지역 제한',
		JOINT_VENTURE_MANDATORY: '지역의무공동도급 적용',
		PQ_REQUIRED: 'PQ 필요',
		PERFORMANCE_RECORD_REQUIRED: '실적경쟁',
		SITE_EXPLANATION_REQUIRED: '현장 설명 필요',
		CROSS_MARKET_ALLOWED: '상호시장 진출 허용',
		DETAILED_BID: '내역입찰'
	}[value];
}

export function sectionCollectionStatusLabel(value: SectionCollectionStatus): string {
	return {
		NOT_REQUESTED: '수집 요청 전',
		PENDING: '수집 대기',
		PROCESSING: '수집 중',
		SUCCEEDED: '수집 완료',
		PARTIALLY_FAILED: '일부 수집 실패',
		FAILED: '수집 실패'
	}[value];
}

export function sectionCollectionStatusTone(value: SectionCollectionStatus): StatusTone {
	return {
		NOT_REQUESTED: 'neutral',
		PENDING: 'neutral',
		PROCESSING: 'info',
		SUCCEEDED: 'success',
		PARTIALLY_FAILED: 'warning',
		FAILED: 'danger'
	}[value] as StatusTone;
}

export function sectionCollectionReasonLabel(value: SectionCollectionReasonCode): string {
	return {
		NO_COLLECTION_REQUEST: '수집 요청 없음',
		WAITING_FOR_SOURCE: '원천 응답 대기',
		WAITING_FOR_RETRY: '재시도 대기',
		SOURCE_PROCESSING: '원천 처리 중',
		COLLECTION_COMPLETED: '수집 완료',
		CURRENT_RESULT_NOT_CONFIRMED: '현재 결과 미확정',
		ITEM_PROCESSING_PARTIALLY_FAILED: '일부 항목 처리 실패',
		EXTERNAL_COLLECTION_FAILED: '외부 수집 실패',
		SOURCE_PROCESSING_FAILED: '원천 처리 실패',
		UPSTREAM_SKIPPED: '상위 작업 미실행',
		COLLECTION_ABORTED: '수집 중단'
	}[value];
}

export function sectionFreshnessLabel(value: SectionFreshness): string {
	return {
		NO_SUCCESS: '정상 수집 이력 없음',
		CURRENT: '최신 데이터',
		STALE: '이전 데이터 표시 중'
	}[value];
}

export function sectionCollectionStateLabel(value: SectionCollectionState): string {
	const status = sectionCollectionStatusLabel(value.status);
	return value.freshness === 'STALE' ? `${status} · 이전 데이터` : status;
}

export function collectedValueLabel(
	state: SectionCollectionState,
	lastSuccessfulValueLabel: string
): string {
	return state.freshness === 'NO_SUCCESS'
		? sectionCollectionStateLabel(state)
		: lastSuccessfulValueLabel;
}

export function valueAvailabilityLabel(value: ValueAvailability, providedLabel = '제공됨'): string {
	return {
		PROVIDED: providedLabel,
		NOT_EVALUATED: '판정 전',
		SOURCE_NOT_PROVIDED: '원천 미제공',
		NOT_APPLICABLE: '해당 없음',
		INCOMPLETE_INPUT: '입력 불완전',
		INVALID_SOURCE: '원천 데이터 오류'
	}[value];
}

export function availableValueLabel<T>(
	availability: ValueAvailability,
	value: T | null,
	format: (provided: T) => string
): string {
	if (availability !== 'PROVIDED') return valueAvailabilityLabel(availability);
	if (value == null) throw new Error('PROVIDED availability requires a value');
	return format(value);
}

export function lastSuccessfulCollectionLabel(
	state: SectionCollectionState,
	format: (provided: string) => string
): string {
	if (state.freshness === 'NO_SUCCESS') return sectionFreshnessLabel(state.freshness);
	if (state.lastSuccessfulAt == null) {
		throw new Error(`${state.freshness} freshness requires lastSuccessfulAt`);
	}
	return format(state.lastSuccessfulAt);
}

export function valueAvailabilityTone(value: ValueAvailability): StatusTone {
	return {
		PROVIDED: 'success',
		NOT_EVALUATED: 'neutral',
		SOURCE_NOT_PROVIDED: 'warning',
		NOT_APPLICABLE: 'neutral',
		INCOMPLETE_INPUT: 'warning',
		INVALID_SOURCE: 'danger'
	}[value] as StatusTone;
}

export function bidResultCompletenessLabel(value: BidResultCompleteness): string {
	return {
		NOT_EVALUATED: '결과 판정 전',
		NOT_PUBLISHED: '결과 미공개',
		RESULTS_AVAILABLE: '결과 제공됨'
	}[value];
}

export function bidResultCompletenessTone(value: BidResultCompleteness): StatusTone {
	return {
		NOT_EVALUATED: 'neutral',
		NOT_PUBLISHED: 'neutral',
		RESULTS_AVAILABLE: 'success'
	}[value] as StatusTone;
}

export function bidNoticeResultStatusLabel(value: BidNoticeResultStatus): string {
	return {
		NOT_PUBLISHED: '게시 전',
		OPENED: '개찰 완료',
		AWARD_PENDING: '낙찰자 결정 중',
		AWARDED: '낙찰',
		UNSUCCESSFUL: '유찰',
		REBID: '재입찰'
	}[value];
}

export function bidNoticeResultStatusTone(value: BidNoticeResultStatus): StatusTone {
	return {
		NOT_PUBLISHED: 'neutral',
		OPENED: 'info',
		AWARD_PENDING: 'warning',
		AWARDED: 'success',
		UNSUCCESSFUL: 'danger',
		REBID: 'warning'
	}[value] as StatusTone;
}

export function bidNoticeScheduleStatusLabel(value: BidNoticeScheduleStatus): string {
	return { UPCOMING: '진행 전', OPEN: '투찰 중', CLOSED: '마감', OPENED: '개찰 완료' }[value];
}

export function bidNoticeDateTypeLabel(value: BidNoticeDateType): string {
	return {
		NOTICE_PUBLISHED: '공고 게시',
		BID_BEGIN: '입찰 시작',
		BID_CLOSE: '투찰 마감',
		OPEN: '개찰'
	}[value];
}

export function amountTypeLabel(value: AmountType): string {
	return { BUDGET: '예산금액/배정예산', ESTIMATED_PRICE: '추정가격', BASE_PRICE: '기초금액' }[
		value
	];
}

export function amountPresenceLabel(value: AmountPresence): string {
	return { HAS_VALUE: '값 있음', MISSING: '값 없음' }[value];
}

export function bidNoticeSortLabel(value: BidNoticeSort, amountType: AmountType): string {
	return {
		BID_CLOSE_ASC: '투찰 마감 빠른 순',
		BID_CLOSE_DESC: '투찰 마감 늦은 순',
		UPDATED_DESC: '최근 수정 순',
		AMOUNT_DESC: `${amountTypeLabel(amountType)} 높은 순`
	}[value];
}

export function dataQualityFlagLabel(value: DataQualityFlag): string {
	return {
		MISSING_SCHEDULE: '일정 누락',
		MISSING_AMOUNT: '전체 금액 누락',
		PUBLISHED_BASE_PRICE_MISSING: '공개 상태지만 기초금액 없음',
		LOCAL_RESTRICTED_WITHOUT_REGION: '지역 제한인데 참가 지역 없음',
		INDUSTRY_RESTRICTED_WITHOUT_INDUSTRY: '업종 제한인데 업종 없음',
		ORIGINAL_NOTICE_MISSING: '원문 연결 없음'
	}[value];
}

export function quickFilterLabel(value: QuickFilter): string {
	return {
		ACTION_REQUIRED: '조치 필요',
		ENRICHMENT_INCOMPLETE: '보강 미완료',
		COLLECTION_FAILED: '수집 실패',
		A_VALUE_REVIEW: 'A값 검토 필요',
		BASE_AMOUNT_MISSING: '기초금액 미수신',
		REGION_REVIEW: '지역 매핑 검토',
		INDUSTRY_MISSING: '업종 정보 누락',
		DATA_ANOMALY: '데이터 이상',
		CLOSING_TODAY: '오늘 마감',
		CHANGED_OR_CANCELLED: '취소·정정'
	}[value];
}

export function metadataAvailabilityLabel(value: MetadataAvailability): string {
	return {
		PROVIDED: '제공됨',
		NOT_PROVIDED: '원천 미제공',
		NOT_APPLICABLE: '해당 없음'
	}[value];
}

export function metadataAvailabilityTone(value: MetadataAvailability): StatusTone {
	return {
		PROVIDED: 'info',
		NOT_PROVIDED: 'warning',
		NOT_APPLICABLE: 'neutral'
	}[value] as StatusTone;
}

export function booleanFactLabel(value: boolean, trueLabel: string, falseLabel: string): string {
	return value ? trueLabel : falseLabel;
}

export function booleanFactTone(value: boolean): StatusTone {
	return value ? 'success' : 'neutral';
}

export function optionalBooleanFactLabel(
	fact: OptionalBooleanFact,
	trueLabel: string,
	falseLabel: string
): string {
	return fact.availability === 'PROVIDED'
		? booleanFactLabel(fact.value, trueLabel, falseLabel)
		: metadataAvailabilityLabel(fact.availability);
}

export function optionalBooleanFactTone(fact: OptionalBooleanFact): StatusTone {
	if (fact.availability !== 'PROVIDED') return metadataAvailabilityTone(fact.availability);
	return fact.value ? 'success' : 'neutral';
}

export function regionalMandatoryJointContractLabel(
	value: RegionalMandatoryJointContractStatus
): string {
	return {
		APPLICABLE: '지역의무공동도급 적용',
		REFER_TO_NOTICE: '공고서 확인 필요',
		NOT_PROVIDED: '원천 미제공',
		NOT_APPLICABLE: '해당 없음'
	}[value];
}

export function regionalMandatoryJointContractTone(
	value: RegionalMandatoryJointContractStatus
): StatusTone {
	return {
		APPLICABLE: 'success',
		REFER_TO_NOTICE: 'warning',
		NOT_PROVIDED: 'warning',
		NOT_APPLICABLE: 'neutral'
	}[value] as StatusTone;
}

export function jointSupplyAgreementReceiptLabel(value: JointSupplyAgreementReceipt): string {
	switch (value.agreementReceiptType) {
		case 'ELECTRONIC':
			return '전자 제출';
		case 'MANUAL':
			return '수기 제출';
		case 'NOT_REQUIRED':
			return '제출 대상 아님';
		case 'REFER_TO_NOTICE':
			return '공고서 확인 필요';
		case 'OTHER':
			return value.agreementReceiptMethod;
		case 'NOT_PROVIDED':
			return '원천 미제공';
	}
}

export function jointSupplyAgreementReceiptTone(
	value: JointSupplyAgreementReceiptType
): StatusTone {
	return {
		ELECTRONIC: 'info',
		MANUAL: 'info',
		NOT_REQUIRED: 'neutral',
		REFER_TO_NOTICE: 'warning',
		OTHER: 'info',
		NOT_PROVIDED: 'warning'
	}[value] as StatusTone;
}

export function agreementDeadlineLabel(value: MetadataAvailability, providedLabel: string): string {
	return {
		PROVIDED: providedLabel,
		NOT_PROVIDED: '마감일시 원천 미제공',
		NOT_APPLICABLE: '제출 대상 아님'
	}[value];
}

export function bidNoticeIndustryDisplayLabel(
	eligibility: Pick<BidNoticeEligibility, 'industries' | 'licenseLimitStatus'>
): string {
	return industryCollectionLabel(
		eligibility.licenseLimitStatus,
		eligibility.industries.map((item) => item.name),
		eligibility.industries.length
	);
}

export function industryCollectionLabel(
	status: EnrichmentStatus,
	industryNames: string[],
	totalCount: number
): string {
	if (status !== 'HAS_ROWS') return licenseLimitStatusLabel(status);
	if (!industryNames.length) return licenseLimitStatusLabel(status);
	return `${industryNames.join(', ')}${totalCount > industryNames.length ? ` 외 ${totalCount - industryNames.length}개` : ''}`;
}

export function participationRegionCollectionLabel(
	status: EnrichmentStatus,
	displayName: string | null
): string {
	return status === 'HAS_ROWS'
		? sourceValueLabel(displayName)
		: participationRegionStatusLabel(status);
}

export function bidNoticeStatusLabel(value: BidNoticeStatus): string {
	return {
		NORMAL: '일반',
		MODIFIED: '변경',
		CANCELLED: '취소',
		REBID: '재입찰'
	}[value];
}

/** 변경·취소 공고가 운영 판단에 미치는 의미만 설명하고 실제 변경 사유는 추론하지 않는다. */
export function bidNoticeStatusDescription(value: BidNoticeStatus): string | null {
	return {
		NORMAL: null,
		MODIFIED: '변경된 일정과 입찰 조건을 상세에서 다시 확인해야 하는 공고입니다.',
		CANCELLED: '발주기관이 취소했으며 입찰 진행 대상이 아닐 수 있는 공고입니다.',
		REBID: null
	}[value];
}

export interface AdminBidNoticeBaseAmountPresentation {
	value: string;
	context: string | null;
	tone: StatusTone;
}

/** 수집 freshness를 먼저 적용한 뒤 catalog와 행 availability로 기초금액 표시를 결정한다. */
export function adminBidNoticeBaseAmountPresentation(
	row: AdminBidNoticeListRow,
	management: AdminBidNoticeListManagementSummary
): AdminBidNoticeBaseAmountPresentation {
	if (row.contractIssue) {
		return { value: '기초금액 확인 필요', context: '목록 응답 계약 오류', tone: 'danger' };
	}

	const collection = management.displayState.baseAmount;
	if (collection.freshness === 'NO_SUCCESS') {
		const value = {
			NOT_REQUESTED: '기초금액 확인 전',
			PENDING: '기초금액 수집 대기',
			PROCESSING: '기초금액 수집 중',
			PARTIALLY_FAILED: '기초금액 일부 수집 실패',
			FAILED: '기초금액 수집 실패',
			SUCCEEDED: '기초금액 확인 필요'
		}[collection.status];
		return {
			value,
			context: null,
			tone:
				collection.status === 'SUCCEEDED'
					? 'danger'
					: sectionCollectionStatusTone(collection.status)
		};
	}

	if (management.scope === 'CLASSIFICATION' && management.knownClassificationCount === 0) {
		const catalogAvailability = management.classificationCatalogAvailability;
		const value =
			catalogAvailability === 'SOURCE_NOT_PROVIDED'
				? '분류 확인 완료 · 기초금액 없음'
				: `기초금액 ${valueAvailabilityLabel(catalogAvailability)}`;
		return {
			value,
			context: collection.freshness === 'STALE' ? sectionCollectionStateLabel(collection) : null,
			tone:
				collection.freshness === 'STALE' ? 'warning' : valueAvailabilityTone(catalogAvailability)
		};
	}

	let value: string;
	let tone: StatusTone;
	if (row.baseAmountAvailability === 'PROVIDED' && row.baseAmount != null) {
		value = `${formatAmount(row.baseAmount)}원`;
		tone = 'success';
	} else {
		value = `기초금액 ${valueAvailabilityLabel(row.baseAmountAvailability)}`;
		tone = valueAvailabilityTone(row.baseAmountAvailability);
	}

	return {
		value,
		context: collection.freshness === 'STALE' ? sectionCollectionStateLabel(collection) : null,
		tone: collection.freshness === 'STALE' ? 'warning' : tone
	};
}

function formatAmount(value: number): string {
	return value.toLocaleString('ko-KR');
}

export function enrichmentStatusLabel(value: EnrichmentStatus): string {
	return {
		UNKNOWN: '수집 전',
		HAS_ROWS: '수집 완료',
		NO_ROWS: '제한 없음',
		FETCH_FAILED: '수집 실패'
	}[value];
}

export function enrichmentStatusTone(value: EnrichmentStatus): StatusTone {
	return {
		UNKNOWN: 'neutral',
		HAS_ROWS: 'success',
		NO_ROWS: 'neutral',
		FETCH_FAILED: 'danger'
	}[value] as StatusTone;
}

export function licenseLimitStatusLabel(value: EnrichmentStatus): string {
	return {
		UNKNOWN: '업종 정보 수집 전',
		HAS_ROWS: '업종 정보 수집 완료',
		NO_ROWS: '업종 제한 없음',
		FETCH_FAILED: '업종 정보 수집 실패'
	}[value];
}

export function participationRegionStatusLabel(value: EnrichmentStatus): string {
	return {
		UNKNOWN: '참가 지역 수집 전',
		HAS_ROWS: '참가 지역 수집 완료',
		NO_ROWS: '지역 제한 없음',
		FETCH_FAILED: '참가 지역 수집 실패'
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

export function baseAmountValueLabel(
	value: number | null,
	status: BaseAmountPublicationStatus
): string {
	return status === 'PUBLISHED'
		? sourceValueLabel(value, (amount) => `${amount.toLocaleString('ko-KR')}원`)
		: baseAmountStatusLabel(status);
}

export function lowerBoundRateValueLabel(
	value: number | null,
	status: import('./bid-notice').LowerBoundRateStatus
): string {
	return status === 'NOT_PROVIDED' ? '원천 미제공' : sourceValueLabel(value, (rate) => `${rate}%`);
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

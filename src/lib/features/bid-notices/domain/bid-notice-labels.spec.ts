import { describe, expect, it } from 'vitest';
import {
	aValueStatusLabel,
	agreementDeadlineLabel,
	availableValueLabel,
	baseAmountValueLabel,
	baseAmountStatusLabel,
	bidNoticeDataQualityLabel,
	bidNoticeResultStatusLabel,
	bidNoticeSortLabel,
	bidResultCompletenessLabel,
	contractMethodLabel,
	collectedValueLabel,
	eligibilityFlagLabel,
	industryCollectionLabel,
	lastSuccessfulCollectionLabel,
	isPurchaseItemCollectionTarget,
	jointSupplyAgreementReceiptLabel,
	metadataAvailabilityLabel,
	missingBasePriceLabel,
	optionalBooleanFactLabel,
	optionalBooleanFactTone,
	participationRegionCollectionLabel,
	regionalMandatoryJointContractLabel,
	regionMappingStatusLabel,
	sectionCollectionStateLabel,
	sectionCollectionStatusLabel,
	sourceValueLabel,
	valueAvailabilityLabel
} from './bid-notice-labels';

describe('bid notice operational labels', () => {
	it('distinguishes an unchecked base price from a confirmed missing value', () => {
		expect(missingBasePriceLabel('UNCHECKED')).toBe('기초금액 확인 전');
		expect(missingBasePriceLabel('PUBLISHED')).toBe('기초금액 값 누락');
		expect(missingBasePriceLabel('RECHECK_EXHAUSTED')).toBe('기초금액 재확인 실패');
	});

	it('uses explicit labels for review and failure states', () => {
		expect(baseAmountStatusLabel('RECHECK_EXHAUSTED')).toBe('기초금액 재확인 실패');
		expect(aValueStatusLabel('RECONCILIATION_REQUIRED')).toBe('A값 검토 필요');
		expect(aValueStatusLabel('RECHECK_EXHAUSTED')).toBe('A값 재확인 실패');
		expect(regionMappingStatusLabel('NEEDS_REVIEW')).toBe('매핑 검토 필요');
		expect(regionMappingStatusLabel('UNMATCHED')).toBe('매핑 실패');
	});

	it('formats ordinary source values without inventing a missing-value reason', () => {
		expect(sourceValueLabel(null)).toBe('원천 미제공');
		expect(sourceValueLabel(0, (value) => `${value}원`)).toBe('0원');
	});

	it('uses collection status before nullable industry and region values', () => {
		expect(industryCollectionLabel('FETCH_FAILED', ['전기공사업'], 1)).toBe('업종 정보 수집 실패');
		expect(industryCollectionLabel('HAS_ROWS', ['전기공사업'], 2)).toBe('전기공사업 외 1개');
		expect(industryCollectionLabel('HAS_ROWS', [], 1)).toBe('업종 정보 수집 완료');
		expect(participationRegionCollectionLabel('NO_ROWS', '서울특별시')).toBe('지역 제한 없음');
		expect(participationRegionCollectionLabel('HAS_ROWS', null)).toBe('원천 미제공');
	});

	it('uses publication status as the authority for base amount display', () => {
		expect(baseAmountValueLabel(1000, 'UNCHECKED')).toBe('기초금액 확인 전');
		expect(baseAmountValueLabel(1000, 'RECHECK_EXHAUSTED')).toBe('기초금액 재확인 실패');
		expect(baseAmountValueLabel(1000, 'PUBLISHED')).toBe('1,000원');
	});

	it('labels collection, freshness, availability, and result enums without nullable inference', () => {
		expect(sectionCollectionStatusLabel('PROCESSING')).toBe('수집 중');
		expect(
			sectionCollectionStateLabel({
				status: 'FAILED',
				reasonCode: 'SOURCE_PROCESSING_FAILED',
				freshness: 'STALE',
				lastAttemptedAt: null,
				lastSuccessfulAt: null,
				sourceVersionAt: null
			})
		).toBe('수집 실패 · 이전 데이터');
		expect(valueAvailabilityLabel('INCOMPLETE_INPUT')).toBe('입력 불완전');
		expect(valueAvailabilityLabel('PROVIDED', '12,000원')).toBe('12,000원');
		expect(bidResultCompletenessLabel('NOT_PUBLISHED')).toBe('결과 미공개');
		expect(bidNoticeResultStatusLabel('AWARDED')).toBe('낙찰');
	});

	it('validates provided value and collection freshness invariants before formatting', () => {
		expect(availableValueLabel('PROVIDED', 12000, (value) => `${value}원`)).toBe('12000원');
		expect(availableValueLabel('SOURCE_NOT_PROVIDED', null, String)).toBe('원천 미제공');
		expect(() => availableValueLabel('PROVIDED', null, String)).toThrow(
			'PROVIDED availability requires a value'
		);

		expect(
			lastSuccessfulCollectionLabel(
				{
					status: 'SUCCEEDED',
					reasonCode: 'COLLECTION_COMPLETED',
					freshness: 'CURRENT',
					lastAttemptedAt: '2026-08-16T10:00:00+09:00',
					lastSuccessfulAt: '2026-08-16T10:00:00+09:00',
					sourceVersionAt: null
				},
				(value) => value
			)
		).toBe('2026-08-16T10:00:00+09:00');
		expect(() =>
			lastSuccessfulCollectionLabel(
				{
					status: 'SUCCEEDED',
					reasonCode: 'COLLECTION_COMPLETED',
					freshness: 'CURRENT',
					lastAttemptedAt: null,
					lastSuccessfulAt: null,
					sourceVersionAt: null
				},
				String
			)
		).toThrow('CURRENT freshness requires lastSuccessfulAt');
	});

	it('keeps the last successful value for stale collection states', () => {
		const staleState = {
			status: 'FAILED' as const,
			reasonCode: 'SOURCE_PROCESSING_FAILED' as const,
			freshness: 'STALE' as const,
			lastAttemptedAt: '2026-08-16T11:00:00+09:00',
			lastSuccessfulAt: '2026-08-16T10:00:00+09:00',
			sourceVersionAt: '2026-08-16T09:00:00+09:00'
		};
		expect(collectedValueLabel(staleState, '12,000원')).toBe('12,000원');
		expect(collectedValueLabel({ ...staleState, freshness: 'NO_SUCCESS' }, '12,000원')).toBe(
			'수집 실패'
		);
	});

	it('labels Backend sort contracts using the selected amount type', () => {
		expect(bidNoticeSortLabel('UPDATED_DESC', 'ESTIMATED_PRICE')).toBe('최근 수정 순');
		expect(bidNoticeSortLabel('AMOUNT_DESC', 'BUDGET')).toBe('배정예산 높은 순');
		expect(bidNoticeSortLabel('AMOUNT_DESC', 'BASE_PRICE')).toBe('기초금액 높은 순');
	});

	it('uses corrected Backend semantics for eligibility filters', () => {
		expect(eligibilityFlagLabel('JOINT_VENTURE_MANDATORY')).toBe('지역의무공동도급 적용');
		expect(eligibilityFlagLabel('PERFORMANCE_RECORD_REQUIRED')).toBe('실적경쟁');
		expect(eligibilityFlagLabel('CROSS_MARKET_ALLOWED')).toBe('상호시장 진출 허용');
	});

	it('uses explicit administrator data-quality labels', () => {
		expect(bidNoticeDataQualityLabel('HEALTHY')).toBe('데이터 정상');
		expect(bidNoticeDataQualityLabel('ACTION_REQUIRED')).toBe('조치 필요');
		expect(bidNoticeDataQualityLabel('COLLECTION_FAILED')).toBe('수집 실패');
	});

	it('shows purchase items only for goods and translates contract methods', () => {
		expect(isPurchaseItemCollectionTarget('GOODS')).toBe(true);
		expect(isPurchaseItemCollectionTarget('CONSTRUCTION')).toBe(false);
		expect(isPurchaseItemCollectionTarget('SERVICE')).toBe(false);
		expect(contractMethodLabel('PRIVATE')).toBe('수의계약');
	});

	it('keeps provided false distinct from missing and not-applicable Boolean facts', () => {
		expect(
			optionalBooleanFactLabel({ value: true, availability: 'PROVIDED' }, '국제입찰', '국내입찰')
		).toBe('국제입찰');
		expect(
			optionalBooleanFactLabel({ value: false, availability: 'PROVIDED' }, '국제입찰', '국내입찰')
		).toBe('국내입찰');
		expect(
			optionalBooleanFactLabel(
				{ value: null, availability: 'NOT_PROVIDED' },
				'국제입찰',
				'국내입찰'
			)
		).toBe('원천 미제공');
		expect(
			optionalBooleanFactLabel(
				{ value: null, availability: 'NOT_APPLICABLE' },
				'국제입찰',
				'국내입찰'
			)
		).toBe('해당 없음');
		expect(optionalBooleanFactTone({ value: false, availability: 'PROVIDED' })).toBe('neutral');
		expect(optionalBooleanFactTone({ value: null, availability: 'NOT_PROVIDED' })).toBe('warning');
	});

	it.each([
		['PROVIDED', '제공됨'],
		['NOT_PROVIDED', '원천 미제공'],
		['NOT_APPLICABLE', '해당 없음']
	] as const)('labels metadata availability %s without guessing', (availability, label) => {
		expect(metadataAvailabilityLabel(availability)).toBe(label);
	});

	it.each([
		['APPLICABLE', '지역의무공동도급 적용'],
		['REFER_TO_NOTICE', '공고서 확인 필요'],
		['NOT_PROVIDED', '원천 미제공'],
		['NOT_APPLICABLE', '해당 없음']
	] as const)('labels regional mandatory status %s', (status, label) => {
		expect(regionalMandatoryJointContractLabel(status)).toBe(label);
	});

	it.each([
		['ELECTRONIC', null, '전자 제출'],
		['MANUAL', null, '수기 제출'],
		['NOT_REQUIRED', null, '제출 대상 아님'],
		['REFER_TO_NOTICE', null, '공고서 확인 필요'],
		['OTHER', '방문 제출', '방문 제출'],
		['NOT_PROVIDED', null, '원천 미제공']
	] as const)('labels joint-supply receipt type %s', (agreementReceiptType, method, label) => {
		const receipt =
			agreementReceiptType === 'OTHER'
				? { agreementReceiptType, agreementReceiptMethod: method }
				: { agreementReceiptType, agreementReceiptMethod: method };

		expect(jointSupplyAgreementReceiptLabel(receipt)).toBe(label);
	});

	it('uses availability rather than a null deadline to choose the deadline label', () => {
		expect(agreementDeadlineLabel('PROVIDED', '2026. 08. 15. 18:00')).toBe('2026. 08. 15. 18:00');
		expect(agreementDeadlineLabel('NOT_PROVIDED', 'ignored')).toBe('마감일시 원천 미제공');
		expect(agreementDeadlineLabel('NOT_APPLICABLE', 'ignored')).toBe('제출 대상 아님');
	});
});

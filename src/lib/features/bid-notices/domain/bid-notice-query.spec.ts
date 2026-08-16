import { describe, expect, it } from 'vitest';
import {
	buildAdminBidNoticeApiParams,
	buildSupportedBidNoticeApiParams,
	getAppliedBidNoticeFilterChips,
	getPendingBidNoticeFilterChips,
	parseBidNoticeQuery
} from './bid-notice-query';

describe('parseBidNoticeQuery', () => {
	it('normalizes supported filters, advanced filters, and pagination', () => {
		const searchParams = new URLSearchParams({
			keyword: '  도로 공사 ',
			bidType: 'CONSTRUCTION',
			dateType: 'BID_CLOSE',
			from: '2026-07-01',
			to: 'invalid',
			amountType: 'ESTIMATED_PRICE',
			minAmount: '100000000',
			lowerBoundRateMin: '87.745',
			size: '50',
			page: '-3'
		});
		searchParams.append('status', 'NORMAL');
		searchParams.append('status', 'CANCELLED');
		searchParams.append('baseAmountStatus', 'UNCHECKED');
		searchParams.append('aValueStatus', 'RECONCILIATION_REQUIRED');
		searchParams.append('quickFilter', 'ACTION_REQUIRED');

		expect(parseBidNoticeQuery(searchParams)).toMatchObject({
			keyword: '도로 공사',
			bidType: 'CONSTRUCTION',
			statuses: ['NORMAL', 'CANCELLED'],
			dateType: 'BID_CLOSE',
			from: '2026-07-01',
			to: undefined,
			amountType: 'ESTIMATED_PRICE',
			minAmount: 100000000,
			lowerBoundRateMin: 87.745,
			baseAmountStatuses: ['UNCHECKED'],
			aValueStatuses: ['RECONCILIATION_REQUIRED'],
			quickFilters: ['ACTION_REQUIRED'],
			size: 50,
			page: 0
		});
	});

	it('rejects unknown enum values and unsafe numeric values', () => {
		const query = parseBidNoticeQuery(
			new URLSearchParams({
				bidType: 'UNKNOWN',
				status: 'DELETED',
				minAmount: '-1',
				lowerBoundRateMax: '101',
				size: '20.5',
				page: '2junk',
				sort: 'DROP_TABLE'
			})
		);

		expect(query).toMatchObject({
			bidType: undefined,
			statuses: [],
			minAmount: undefined,
			lowerBoundRateMax: undefined,
			size: 20,
			page: 0,
			sort: 'BID_CLOSE_ASC'
		});
	});

	it('keeps every eligibility filter supported by the Backend contract', () => {
		const searchParams = new URLSearchParams();
		searchParams.append('eligibilityFlag', 'JOINT_VENTURE_MANDATORY');
		searchParams.append('eligibilityFlag', 'PERFORMANCE_RECORD_REQUIRED');
		searchParams.append('eligibilityFlag', 'CROSS_MARKET_ALLOWED');
		searchParams.append('eligibilityFlag', 'PQ_REQUIRED');

		expect(parseBidNoticeQuery(searchParams).eligibilityFlags).toEqual([
			'JOINT_VENTURE_MANDATORY',
			'PERFORMANCE_RECORD_REQUIRED',
			'CROSS_MARKET_ALLOWED',
			'PQ_REQUIRED'
		]);
	});

	it('rejects calendar-invalid dates', () => {
		const query = parseBidNoticeQuery(
			new URLSearchParams({
				from: '2026-02-30',
				to: '2026-99-99'
			})
		);

		expect(query.from).toBeUndefined();
		expect(query.to).toBeUndefined();
	});

	it('keeps legacy bid close parameters compatible', () => {
		const query = parseBidNoticeQuery(
			new URLSearchParams({
				bidCloseFrom: '2026-07-01',
				bidCloseTo: '2026-07-31'
			})
		);

		expect(query.dateType).toBe('BID_CLOSE');
		expect(query.from).toBe('2026-07-01');
		expect(query.to).toBe('2026-07-31');
	});
});

describe('buildSupportedBidNoticeApiParams', () => {
	it('maps Backend-supported list filters to the public query contract', () => {
		const query = parseBidNoticeQuery(
			new URLSearchParams({
				keyword: '환경개선',
				bidType: 'CONSTRUCTION',
				status: 'MODIFIED',
				scheduleStatus: 'OPENED',
				contractMethod: 'LIMITED',
				dateType: 'BID_CLOSE',
				from: '2026-07-01',
				to: '2026-07-31',
				amountType: 'ESTIMATED_PRICE',
				minAmount: '100000000',
				maxAmount: '200000000',
				sort: 'UPDATED_DESC',
				size: '50',
				page: '2'
			})
		);
		const params = buildSupportedBidNoticeApiParams(query);

		expect(Object.fromEntries(params)).toEqual({
			page: '2',
			size: '50',
			sort: 'noticePublishedAt,desc',
			keyword: '환경개선',
			bidTypes: 'CONSTRUCTION',
			statuses: 'MODIFIED',
			progressStates: 'RESULT_AVAILABLE',
			contractMethods: 'LIMITED',
			bidCloseFrom: '2026-07-01',
			bidCloseTo: '2026-07-31',
			estimatedPriceMin: '100000000',
			estimatedPriceMax: '200000000'
		});
	});

	it('maps the published date range independently from the bid close range', () => {
		const query = parseBidNoticeQuery(
			new URLSearchParams({
				dateType: 'NOTICE_PUBLISHED',
				from: '2026-07-01',
				to: '2026-07-31'
			})
		);
		const params = buildSupportedBidNoticeApiParams(query);

		expect(params.get('noticePublishedFrom')).toBe('2026-07-01');
		expect(params.get('noticePublishedTo')).toBe('2026-07-31');
		expect(params.has('bidCloseFrom')).toBe(false);
	});

	it('does not map unsupported date criteria onto bid close parameters', () => {
		const query = parseBidNoticeQuery(
			new URLSearchParams({
				dateType: 'OPEN',
				from: '2026-07-01',
				to: '2026-07-31'
			})
		);

		expect(buildSupportedBidNoticeApiParams(query).has('bidCloseFrom')).toBe(false);
		expect(buildSupportedBidNoticeApiParams(query).has('bidCloseTo')).toBe(false);
	});

	it('does not send a reversed bid close range to Backend', () => {
		const query = parseBidNoticeQuery(
			new URLSearchParams({
				dateType: 'BID_CLOSE',
				from: '2026-08-01',
				to: '2026-07-01'
			})
		);
		const params = buildSupportedBidNoticeApiParams(query);

		expect(params.has('bidCloseFrom')).toBe(false);
		expect(params.has('bidCloseTo')).toBe(false);
	});
});

describe('buildAdminBidNoticeApiParams', () => {
	it('forwards every administrator filter group to the Backend contract', () => {
		const searchParams = new URLSearchParams({
			bidType: 'CONSTRUCTION',
			scheduleStatus: 'OPENED',
			dateType: 'OPEN',
			from: '2026-08-01',
			to: '2026-08-13',
			industryKeyword: '토목',
			participationRegionKeyword: '창원시',
			amountType: 'BASE_PRICE',
			minAmount: '1000000',
			amountPresence: 'HAS_VALUE',
			lowerBoundRateMin: '87.745',
			sort: 'BID_CLOSE_DESC'
		});
		searchParams.append('eligibilityFlag', 'LOCAL_RESTRICTED');
		searchParams.append('baseAmountStatus', 'PUBLISHED');
		searchParams.append('aValueStatus', 'PUBLISHED');
		searchParams.append('participationRegionStatus', 'HAS_ROWS');
		searchParams.append('regionMappingStatus', 'MATCHED_EXACT');
		searchParams.append('dataQuality', 'MISSING_SCHEDULE');
		searchParams.append('quickFilter', 'CLOSING_TODAY');

		const params = buildAdminBidNoticeApiParams(parseBidNoticeQuery(searchParams));

		expect(params.get('dateType')).toBe('OPEN');
		expect(params.get('from')).toBe('2026-08-01');
		expect(params.get('industryKeyword')).toBe('토목');
		expect(params.get('participationRegionKeyword')).toBe('창원시');
		expect(params.getAll('eligibilityFlag')).toEqual(['LOCAL_RESTRICTED']);
		expect(params.getAll('baseAmountStatus')).toEqual(['PUBLISHED']);
		expect(params.getAll('aValueStatus')).toEqual(['PUBLISHED']);
		expect(params.getAll('participationRegionStatus')).toEqual(['HAS_ROWS']);
		expect(params.getAll('regionMappingStatus')).toEqual(['MATCHED_EXACT']);
		expect(params.getAll('dataQuality')).toEqual(['MISSING_SCHEDULE']);
		expect(params.getAll('quickFilter')).toEqual(['CLOSING_TODAY']);
		expect(params.get('sort')).toBe('BID_CLOSE_DESC');
	});
});

describe('getPendingBidNoticeFilterChips', () => {
	it('does not report filters as pending after the administrator API is connected', () => {
		const searchParams = new URLSearchParams({
			keyword: '환경개선',
			dateType: 'BID_CLOSE',
			from: '2026-07-01',
			bidType: 'CONSTRUCTION'
		});
		searchParams.append('aValueStatus', 'RECONCILIATION_REQUIRED');

		expect(getPendingBidNoticeFilterChips(parseBidNoticeQuery(searchParams))).toEqual([]);
	});

	it('reports Backend-supported filters as applied', () => {
		const searchParams = new URLSearchParams({
			bidType: 'GOODS',
			scheduleStatus: 'OPEN',
			amountType: 'ESTIMATED_PRICE',
			minAmount: '1000000'
		});
		searchParams.append('status', 'NORMAL');
		searchParams.append('contractMethod', 'GENERAL');

		expect(getAppliedBidNoticeFilterChips(parseBidNoticeQuery(searchParams))).toEqual([
			{ key: 'bidType', label: '업무: 물품', pending: false },
			{ key: 'status', label: '공고 상태: 일반', pending: false },
			{ key: 'scheduleStatus', label: '진행: 투찰 중', pending: false },
			{ key: 'contractMethod', label: '계약 방식: 일반경쟁', pending: false },
			{ key: 'amount', label: '추정가격 조건', pending: false }
		]);
	});
});

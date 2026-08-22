import { describe, expect, it } from 'vitest';
import type { BidNoticeClassificationContext, SectionCollectionState } from './bid-notice';
import type { BidNoticeResult, BidNoticeResultSection } from './bid-notice-result';
import {
	bidNoticeDisplayName,
	buildBidResultClassificationSummaries,
	assertBidResultClassificationContract,
	latestBidResult,
	newestBidResultsFirst,
	parseBidResultModalQuery
} from './bid-notice-classification';

const completedState: SectionCollectionState = {
	status: 'SUCCEEDED',
	reasonCode: 'COLLECTION_COMPLETED',
	freshness: 'CURRENT',
	lastAttemptedAt: '2026-08-20T10:00:00+09:00',
	lastSuccessfulAt: '2026-08-20T10:00:00+09:00',
	sourceVersionAt: '2026-08-20T09:00:00+09:00'
};

const result = (id: string, bidClsfcNo: string, rbidNo: string): BidNoticeResult => ({
	id,
	bidClsfcNo,
	rbidNo,
	resultStatus: 'AWARDED',
	plannedOpenAt: null,
	actualOpenAt: null,
	participantCount: 1,
	openingResultMessage: null,
	openingFirstPlace: null,
	winner: {
		companyName: '테스트상사',
		businessNo: '1234567890',
		ceoName: null,
		address: null,
		phone: null,
		successfulBidAmount: 100,
		successfulBidRate: null,
		successfulBidDate: null
	},
	failing: null,
	rebid: null,
	recheck: null
});

describe('bid notice classification policy', () => {
	it('adds a classification suffix only for a selected multi-classification notice', () => {
		expect(bidNoticeDisplayName('교복 구매', 2, '2')).toBe('교복 구매 [2분류]');
		expect(bidNoticeDisplayName('교복 구매', 1, '2')).toBe('교복 구매');
		expect(bidNoticeDisplayName('교복 구매', 2, null)).toBe('교복 구매');
	});

	it('rejects an empty result identity instead of interpreting two different modal scopes', () => {
		const emptyResultId = new URLSearchParams('bidResultId=&resultModal=open');
		expect(parseBidResultModalQuery(emptyResultId)).toEqual({
			bidResultId: null,
			statusModalOpen: true,
			modalOpen: false,
			invalid: true
		});
		expect(parseBidResultModalQuery(new URLSearchParams('bidResultId=902'))).toEqual({
			bidResultId: '902',
			statusModalOpen: false,
			modalOpen: true,
			invalid: false
		});
	});

	it('selects and orders the latest round by numeric value instead of string order', () => {
		const results = [result('2', '1', '2'), result('10', '1', '10'), result('1', '1', '1')];

		expect(latestBidResult(results)?.id).toBe('10');
		expect(newestBidResultsFirst(results).map(({ id }) => id)).toEqual(['10', '2', '1']);
	});

	it('keeps classifications without a result by joining from the detail catalog', () => {
		const context: BidNoticeClassificationContext = {
			scope: 'CLASSIFICATION',
			selectedBidClsfcNo: null,
			knownClassificationCount: 2,
			classifications: [{ bidClsfcNo: '1' }, { bidClsfcNo: '2' }]
		};
		const section: BidNoticeResultSection = {
			bidNoticeId: '7',
			sectionCollectionState: completedState,
			completeness: 'RESULTS_AVAILABLE',
			noticeLevelState: null,
			classificationStates: [
				{
					bidClsfcNo: '1',
					completeness: 'RESULTS_AVAILABLE',
					sectionCollectionState: completedState
				},
				{
					bidClsfcNo: '2',
					completeness: 'NOT_PUBLISHED',
					sectionCollectionState: completedState
				}
			],
			results: [result('11', '1', '0')]
		};

		expect(buildBidResultClassificationSummaries(context, section)).toEqual([
			expect.objectContaining({
				bidClsfcNo: '1',
				latestResult: expect.objectContaining({ id: '11' })
			}),
			expect.objectContaining({ bidClsfcNo: '2', latestResult: null })
		]);
		expect(() => assertBidResultClassificationContract(context, section, null)).not.toThrow();
		expect(() =>
			assertBidResultClassificationContract(
				context,
				{
					...section,
					classificationStates: [section.classificationStates[0], section.classificationStates[0]]
				},
				null
			)
		).toThrow('개찰결과 분류 상태 응답이 MAT-132 계약과 일치하지 않습니다.');
		expect(() =>
			assertBidResultClassificationContract(context, { ...section, results: [] }, null)
		).toThrow('개찰결과 분류 상태 응답이 MAT-132 계약과 일치하지 않습니다.');
	});
});

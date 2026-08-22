import type { PageResult } from './admin-bid-notice';
import type { BidResultCompleteness, SectionCollectionState } from './bid-notice';

export type BidNoticeResultStatus =
	'NOT_PUBLISHED' | 'OPENED' | 'AWARD_PENDING' | 'AWARDED' | 'UNSUCCESSFUL' | 'REBID';

export interface BidResultParticipant {
	rank: string | null;
	companyName: string | null;
	ceoName: string | null;
	bidAt: string | null;
	bidRate: number | null;
	bidAmount: number | null;
	resultRemark: string | null;
}

export interface BidNoticeResult {
	id: string;
	bidClsfcNo: string;
	rbidNo: string;
	resultStatus: BidNoticeResultStatus;
	plannedOpenAt: string | null;
	actualOpenAt: string | null;
	participantCount: number | null;
	openingResultMessage: string | null;
	openingFirstPlace: BidResultParticipant | null;
	winner: {
		companyName: string;
		businessNo: string;
		ceoName: string | null;
		address: string | null;
		phone: string | null;
		successfulBidAmount: number | null;
		successfulBidRate: number | null;
		successfulBidDate: string | null;
	} | null;
	failing: { reason: string | null } | null;
	rebid: {
		previousBidResultId: string;
		previousRbidNo: string;
		reason: string | null;
		bidDeadlineAt: string;
		openAt: string;
	} | null;
	recheck: { phase: string; status: string; nextCheckAt: string | null } | null;
}

export interface BidNoticeResultSection {
	bidNoticeId: string;
	sectionCollectionState: SectionCollectionState;
	completeness: BidResultCompleteness;
	noticeLevelState: {
		resultStatus: BidNoticeResultStatus;
		plannedOpenAt: string | null;
		recheck: { phase: string; status: string; nextCheckAt: string | null } | null;
	} | null;
	classificationStates: BidResultClassificationState[];
	results: BidNoticeResult[];
}

export interface BidResultClassificationState {
	bidClsfcNo: string;
	completeness: BidResultCompleteness;
	sectionCollectionState: SectionCollectionState;
}

export interface BidResultParticipantPage extends PageResult<BidResultParticipant> {
	bidNoticeId: string;
	bidResultId: string;
	bidClsfcNo: string;
	rbidNo: string;
}

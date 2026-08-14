export type AValueReviewStatus = 'APPROVED' | 'NEEDS_REVIEW' | 'REJECTED';
export type AValueInclusionMode = 'ALWAYS_WHEN_A_APPLIES' | 'SOURCE_FLAG';
export type AValueReprocessStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface AValueReviewTarget {
	id: string;
	componentCode: string | null;
	sourceAmountField: string;
	componentName: string | null;
	reviewStatus: AValueReviewStatus;
	inclusionMode: AValueInclusionMode | null;
	sourceFlagField: string | null;
	effectiveFrom: string | null;
	effectiveTo: string | null;
	firstSeenAt: string | null;
	reprocessRequestId: string | null;
	duplicate: boolean;
}

export interface AValueApproval {
	componentCode: string;
	componentName: string;
	inclusionMode: AValueInclusionMode;
	sourceFlagField: string | null;
	effectiveFrom: string;
	effectiveTo: string | null;
	officialSource: string;
	officialVersion: string | null;
}

export interface AValueReprocessResult {
	requestId: string;
	status: AValueReprocessStatus;
	lastSourcePayloadId: string | null;
	processedPayloadCount: number;
	succeededItemCount: number;
	failedItemCount: number;
	duplicate: boolean;
}

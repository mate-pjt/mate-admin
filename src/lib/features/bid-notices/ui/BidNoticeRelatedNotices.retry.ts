export interface BidNoticeRelatedRetryIdentity {
	contextKey: string;
	requestVersion: number;
	originalLoadOperation: Promise<unknown>;
}

/** retry가 시작된 상세·분류와 최초 load operation이 아직 현재 화면인지 함께 확인한다. */
export function isCurrentBidNoticeRelatedRetry(
	retry: BidNoticeRelatedRetryIdentity,
	current: {
		contextKey: string;
		requestVersion: number;
		originalLoadOperation: Promise<unknown> | null;
	}
): boolean {
	return (
		retry.contextKey === current.contextKey &&
		retry.requestVersion === current.requestVersion &&
		retry.originalLoadOperation === current.originalLoadOperation
	);
}

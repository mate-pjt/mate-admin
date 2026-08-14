export type ManualCollectionTarget = 'NOTICE' | 'BASE_AMOUNT' | 'A_VALUE' | 'LICENSE' | 'REGION';
export type ManualCollectionStatus =
	'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'PARTIAL_FAILED' | 'FAILED';

export interface ManualCollectionRequest {
	id: string;
	target: ManualCollectionTarget;
	targetLabel: string;
	requester: string;
	reason: string;
	status: ManualCollectionStatus;
	requestedAt: string;
	completedAt: string | null;
	itemCount: number;
	succeededCount: number;
	failedCount: number;
	collectionRunId: string | null;
}

export const targetLabels: Record<ManualCollectionTarget, string> = {
	NOTICE: '공고 원문',
	BASE_AMOUNT: '기초금액',
	A_VALUE: 'A값',
	LICENSE: '면허 제한',
	REGION: '참가 가능 지역'
};

export const statusLabels: Record<ManualCollectionStatus, string> = {
	QUEUED: '대기',
	RUNNING: '실행 중',
	SUCCEEDED: '성공',
	PARTIAL_FAILED: '부분 실패',
	FAILED: '실패'
};

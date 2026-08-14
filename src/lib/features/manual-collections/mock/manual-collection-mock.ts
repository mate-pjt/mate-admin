import type { ManualCollectionRequest } from '../domain/manual-collection';

export const manualCollectionRequests: ManualCollectionRequest[] = [
	{
		id: 'MCR-20260805-0042',
		target: 'A_VALUE',
		targetLabel: '20260805001-00 외 17건',
		requester: '김관리',
		reason: 'A값 미수집 공고 일괄 보강',
		status: 'RUNNING',
		requestedAt: '2026-08-05T11:24:00+09:00',
		completedAt: null,
		itemCount: 18,
		succeededCount: 12,
		failedCount: 0,
		collectionRunId: 'CR-20260805-1124'
	},
	{
		id: 'MCR-20260805-0041',
		target: 'BASE_AMOUNT',
		targetLabel: '20260804077-01',
		requester: '이운영',
		reason: '발표 시각 경과 후 값 없음',
		status: 'SUCCEEDED',
		requestedAt: '2026-08-05T10:05:00+09:00',
		completedAt: '2026-08-05T10:08:31+09:00',
		itemCount: 1,
		succeededCount: 1,
		failedCount: 0,
		collectionRunId: 'CR-20260805-1005'
	},
	{
		id: 'MCR-20260804-0038',
		target: 'LICENSE',
		targetLabel: '20260803012-00 외 5건',
		requester: '박검수',
		reason: '면허 제한 원문 변경 확인',
		status: 'PARTIAL_FAILED',
		requestedAt: '2026-08-04T17:42:00+09:00',
		completedAt: '2026-08-04T17:51:19+09:00',
		itemCount: 6,
		succeededCount: 5,
		failedCount: 1,
		collectionRunId: 'CR-20260804-1742'
	},
	{
		id: 'MCR-20260804-0037',
		target: 'NOTICE',
		targetLabel: '20260804031-00',
		requester: '김관리',
		reason: '정정 공고 원문 재확인',
		status: 'FAILED',
		requestedAt: '2026-08-04T16:11:00+09:00',
		completedAt: '2026-08-04T16:14:44+09:00',
		itemCount: 1,
		succeededCount: 0,
		failedCount: 1,
		collectionRunId: 'CR-20260804-1611'
	},
	{
		id: 'MCR-20260804-0036',
		target: 'REGION',
		targetLabel: '부산광역시 제한 공고 24건',
		requester: '이운영',
		reason: '지역 매핑 버전 17 적용',
		status: 'QUEUED',
		requestedAt: '2026-08-04T15:30:00+09:00',
		completedAt: null,
		itemCount: 24,
		succeededCount: 0,
		failedCount: 0,
		collectionRunId: null
	}
];

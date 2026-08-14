import type {
	CollectionMode,
	CollectionOperation,
	CollectionOperationStatus,
	CollectionRunStatus,
	ProcessingJobStatus
} from './collection-run';
import type { StatusTone } from '$lib/ui/status-badge/status-tone';

const runLabels: Record<string, string> = {
	RUNNING: '수집 중',
	COMPLETED: '완료',
	PARTIALLY_FAILED: '부분 실패',
	FAILED: '실패'
};

const operationLabels: Record<string, string> = {
	BID_NOTICE_LIST: '공고',
	LICENSE_LIMIT: '면허 제한',
	PARTICIPATION_REGION: '참가 지역',
	BASE_AMOUNT: '기초 금액'
};

const operationStatusLabels: Record<string, string> = {
	PENDING: '대기',
	RUNNING: '처리 중',
	COMPLETED: '완료',
	PARTIALLY_FAILED: '부분 실패',
	FAILED: '실패',
	SKIPPED: '건너뜀',
	ABORTED: '중단'
};

const jobStatusLabels: Record<string, string> = {
	RECEIVED: '접수',
	PROCESSING: '처리 중',
	RETRY_WAIT: '재시도 대기',
	PROCESSED: '완료',
	PARTIALLY_PROCESSED: '부분 처리',
	FAILED: '실패'
};

const modeLabels: Record<string, string> = {
	INCREMENTAL: '증분 수집',
	BACKFILL: '과거 수집',
	MANUAL_REPAIR: '수동 복구'
};

const toneByStatus: Record<string, StatusTone> = {
	PENDING: 'neutral',
	RECEIVED: 'neutral',
	RUNNING: 'info',
	PROCESSING: 'info',
	RETRY_WAIT: 'warning',
	COMPLETED: 'success',
	PROCESSED: 'success',
	PARTIALLY_FAILED: 'warning',
	PARTIALLY_PROCESSED: 'warning',
	SKIPPED: 'neutral',
	ABORTED: 'danger',
	FAILED: 'danger'
};

export function collectionRunStatusLabel(status: CollectionRunStatus): string {
	return runLabels[status] ?? '알 수 없음';
}

export function collectionOperationLabel(operation: CollectionOperation): string {
	return operationLabels[operation] ?? operation;
}

export function collectionOperationStatusLabel(status: CollectionOperationStatus): string {
	return operationStatusLabels[status] ?? '알 수 없음';
}

export function processingJobStatusLabel(status: ProcessingJobStatus): string {
	return jobStatusLabels[status] ?? '알 수 없음';
}

export function collectionModeLabel(mode: CollectionMode): string {
	return modeLabels[mode] ?? '알 수 없음';
}

export function statusTone(
	status: CollectionRunStatus | CollectionOperationStatus | ProcessingJobStatus
): StatusTone {
	return toneByStatus[status] ?? 'neutral';
}

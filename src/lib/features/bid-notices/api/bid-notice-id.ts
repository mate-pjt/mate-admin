import { ApiError } from '$lib/api/api-error';

export function toBidNoticeIdNumber(value: string): number {
	if (!/^\d+$/.test(value)) {
		throw new ApiError('공고 ID가 올바르지 않습니다.', 400, 'INVALID_BID_NOTICE_ID');
	}
	const parsed = Number(value);
	if (!Number.isSafeInteger(parsed) || parsed <= 0) {
		throw new ApiError('공고 ID가 올바르지 않습니다.', 400, 'INVALID_BID_NOTICE_ID');
	}
	return parsed;
}

import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error';
import { toLoadError } from './load-error';

describe('toLoadError', () => {
	it.each([
		[401, '로그인이 필요합니다.'],
		[403, '접근 권한이 없습니다.'],
		[404, '요청한 데이터를 찾을 수 없습니다.']
	])('maps HTTP %s to an administrator-facing state', (status, title) => {
		const result = toLoadError(new ApiError('backend message', status, 'CODE', 'trace-id'));

		expect(result).toMatchObject({ status, title, traceId: 'trace-id' });
	});

	it('uses route-specific not-found copy only when the route provides it', () => {
		const result = toLoadError(new ApiError('not found', 404), {
			notFound: {
				title: '수집 실행을 찾을 수 없습니다.',
				description: '삭제되었거나 존재하지 않는 수집 실행입니다.'
			}
		});

		expect(result).toMatchObject({
			status: 404,
			title: '수집 실행을 찾을 수 없습니다.',
			description: '삭제되었거나 존재하지 않는 수집 실행입니다.'
		});
	});

	it('uses a safe connection message for unknown failures', () => {
		const result = toLoadError(new TypeError('Failed to fetch'));

		expect(result).toEqual({
			status: 0,
			title: '운영 데이터를 불러오지 못했습니다.',
			description: '네트워크 연결을 확인한 뒤 다시 시도해주세요.'
		});
	});
});

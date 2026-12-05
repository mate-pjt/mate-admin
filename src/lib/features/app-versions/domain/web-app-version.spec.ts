import { describe, expect, it } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import {
	describeWebAppVersionFailure,
	isWebAppVersionSaveOutcomeUnknown,
	toWebAppVersionInput
} from './web-app-version';

describe('웹 버전 입력', () => {
	it('앞뒤 공백을 지우고 빈 칸은 미설정(null)으로 보낸다', () => {
		expect(toWebAppVersionInput(' 1.2.0 ', '   ')).toEqual({
			latestVersion: '1.2.0',
			minimumVersion: null
		});
	});

	it('형식이나 순서는 화면이 고치지 않고 Backend 판단에 맡긴다', () => {
		expect(toWebAppVersionInput('1.0.0', '2.0.0')).toEqual({
			latestVersion: '1.0.0',
			minimumVersion: '2.0.0'
		});
	});
});

describe('웹 버전 실패 안내', () => {
	it.each([
		['APV001', '숫자 1~3마디'],
		['APV002', '최신 버전보다 높을 수 없습니다']
	])('%s 거절은 저장하지 않았다고 알려 준다', (code, phrase) => {
		const message = describeWebAppVersionFailure(new ApiError('x', 400, code), 'save');
		expect(message).toContain(phrase);
		expect(message).toContain('저장하지 않았습니다');
	});

	it('로그인·권한 오류를 구분한다', () => {
		expect(describeWebAppVersionFailure(new ApiError('x', 401), 'save')).toContain('로그인');
		expect(describeWebAppVersionFailure(new ApiError('x', 403), 'read')).toContain('볼 권한');
		expect(describeWebAppVersionFailure(new ApiError('x', 403), 'save')).toContain('바꿀 권한');
	});

	it('조회가 4xx로 거절되면 입력 확인이 아니라 불러오기 실패로 알려 준다', () => {
		expect(describeWebAppVersionFailure(new ApiError('x', 404), 'read')).toContain(
			'불러오지 못했습니다'
		);
		expect(describeWebAppVersionFailure(new ApiError('x', 404), 'save')).toContain(
			'입력을 확인해 주세요'
		);
	});

	it('저장 중 통신 오류는 저장 여부를 알 수 없다고 알려 준다', () => {
		expect(describeWebAppVersionFailure(new TypeError('network'), 'save')).toContain(
			'저장되었는지 확인할 수 없습니다'
		);
		expect(describeWebAppVersionFailure(new ApiError('x', 500), 'read')).toContain(
			'불러오지 못했습니다'
		);
	});
});

describe('저장 결과를 알 수 없는 실패', () => {
	it('통신 오류·408·5xx만 다시 불러오기 대상으로 본다', () => {
		expect(isWebAppVersionSaveOutcomeUnknown(new TypeError('network'))).toBe(true);
		expect(isWebAppVersionSaveOutcomeUnknown(new ApiError('x', 408))).toBe(true);
		expect(isWebAppVersionSaveOutcomeUnknown(new ApiError('x', 500))).toBe(true);
		expect(isWebAppVersionSaveOutcomeUnknown(new ApiError('x', 400, 'APV001'))).toBe(false);
		expect(isWebAppVersionSaveOutcomeUnknown(new ApiError('x', 403))).toBe(false);
	});
});

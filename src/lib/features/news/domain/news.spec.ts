import { describe, expect, it } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import {
	newsActionError,
	newsConflictMessage,
	parseNewsFilters,
	publicNewsLink,
	validateNewsContent
} from './news';

const valid = { category: 'UPDATE', title: '제목', summary: '요약', body: '본문' } as const;

describe('news domain', () => {
	it('keeps only known URL filters', () => {
		const parse = (query: string) => parseNewsFilters(new URLSearchParams(query));
		expect(parse('status=DRAFT&category=NOTICE')).toEqual({ status: 'DRAFT', category: 'NOTICE' });
		expect(parse('status=deleted&category=')).toEqual({ status: null, category: null });
	});

	it('accepts content at the backend limits, counting Unicode characters', () => {
		expect(validateNewsContent(valid)).toEqual({});
		const atLimit = { title: '가'.repeat(300), summary: '😀'.repeat(200), body: '줄\r\n\t다음' };
		expect(validateNewsContent({ ...valid, ...atLimit })).toEqual({});
	});

	it.each([
		[{ title: '   ' }, { title: '제목을 입력하세요.' }],
		[{ summary: '첫 줄\n둘째 줄' }, { summary: '한 줄 요약은 줄바꿈·탭 없이 한 줄로 입력하세요.' }],
		[{ title: 'a\tb' }, { title: '제목은 줄바꿈·탭 없이 한 줄로 입력하세요.' }],
		[{ summary: '가'.repeat(201) }, { summary: '한 줄 요약은 200자 이하로 입력하세요.' }],
		[{ body: 'a'.repeat(20001) }, { body: '본문은 20,000자 이하로 입력하세요.' }],
		[{ body: 'a\u0000' }, { body: '본문에 쓸 수 없는 제어 문자가 있습니다.' }]
	])('rejects %j', (change, errors) => {
		expect(validateNewsContent({ ...valid, ...change })).toEqual(errors);
	});

	it.each([
		[new ApiError('x', 409, 'NEWS004'), '초안'],
		[new ApiError('x', 400, 'NEWS001'), '20,000자'],
		[new ApiError('x', 401), '로그인'],
		[new ApiError('x', 403), '권한'],
		[new ApiError('x', 404, 'NEWS002'), '찾을 수 없'],
		[new ApiError('서버 오류', 500), '서버 오류'],
		[new TypeError('offline'), '네트워크']
	])('explains %s without asking for a reload', (error, text) => {
		expect(newsActionError(error)).toEqual({
			message: expect.stringContaining(text),
			reload: false
		});
	});

	it('asks for a reload on a revision conflict', () => {
		expect(newsActionError(new ApiError('x', 409, 'NEWS003'))).toEqual({
			message: newsConflictMessage,
			reload: true
		});
	});

	it('links to the user web article or shows the path when no base URL is set', () => {
		const url = 'https://mate.example/news/7';
		expect(publicNewsLink('https://mate.example', '7')).toEqual({ href: url, text: url });
		expect(publicNewsLink('', '7')).toEqual({ href: null, text: '/news/7' });
	});
});

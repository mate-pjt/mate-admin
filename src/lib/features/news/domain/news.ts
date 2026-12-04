import { ApiError } from '$lib/api/api-error';
import type { PaginationResult } from '$lib/ui/pagination/paginate';
import type { StatusTone } from '$lib/ui/status-badge/status-tone';

export const newsCategories = ['UPDATE', 'NOTICE'] as const;
export const newsStatuses = ['DRAFT', 'PUBLISHED', 'UNPUBLISHED'] as const;

export type NewsCategory = (typeof newsCategories)[number];
export type NewsStatus = (typeof newsStatuses)[number];

export const newsCategoryLabel: Record<NewsCategory, string> = {
	UPDATE: '업데이트',
	NOTICE: '공지'
};
export const newsStatusBadge: Record<NewsStatus, { label: string; tone: StatusTone }> = {
	DRAFT: { label: '초안', tone: 'neutral' },
	PUBLISHED: { label: '발행', tone: 'success' },
	UNPUBLISHED: { label: '게시 중단', tone: 'warning' }
};

/** 관리자가 작성·수정하는 글 내용. body는 CommonMark 원문 그대로 저장한다. */
export interface NewsContent {
	category: NewsCategory;
	title: string;
	summary: string;
	body: string;
}

export interface AdminNews extends NewsContent {
	id: string;
	status: NewsStatus;
	revision: number;
	firstPublishedAt: string | null;
	publishedAt: string | null;
	unpublishedAt: string | null;
	updatedAt: string;
}

export type AdminNewsListItem = Omit<AdminNews, 'body' | 'revision'>;

export type AdminNewsPage = PaginationResult<AdminNewsListItem>;

export interface AdminNewsListQuery {
	status: NewsStatus | null;
	category: NewsCategory | null;
	page: number;
	size: number;
}

export type NewsContentErrors = Partial<Record<'title' | 'summary' | 'body', string>>;

function oneOf<T extends string>(values: readonly T[], value: string | null): T | null {
	return values.includes(value as T) ? (value as T) : null;
}

/** URL의 상태·분류 filter 중 Backend가 아는 값만 남기고, 모르는 값은 전체 조회로 돌린다. */
export function parseNewsFilters(params: URLSearchParams) {
	return {
		status: oneOf(newsStatuses, params.get('status')),
		category: oneOf(newsCategories, params.get('category'))
	};
}

export function emptyNewsContent(): NewsContent {
	return { category: 'UPDATE', title: '', summary: '', body: '' };
}

export function newsContentOf(news: NewsContent): NewsContent {
	return { category: news.category, title: news.title, summary: news.summary, body: news.body };
}

/** Backend와 같이 CRLF를 LF로 맞추고 앞뒤 공백을 뺀 뒤 Unicode 문자 단위로 나눈다. */
function normalizedCharacters(value: string): string[] {
	return [...value.replace(/\r\n/g, '\n').trim()];
}

export function newsTextLength(value: string): number {
	return normalizedCharacters(value).length;
}

/** 제목·요약은 줄바꿈·탭·제어 문자를, 본문은 줄바꿈·탭을 뺀 제어 문자를 막는다(Backend NEWS001과 같은 기준). */
function hasForbiddenCharacter(characters: string[], multiline: boolean): boolean {
	return characters.some((character) => {
		const code = character.codePointAt(0)!;
		const allowedWhitespace = multiline && (code === 0x0a || code === 0x09);
		return (
			(code <= 0x1f && !allowedWhitespace) ||
			(code >= 0x7f && code <= 0x9f) ||
			(code >= 0xd800 && code <= 0xdfff) ||
			(!multiline && (code === 0x2028 || code === 0x2029))
		);
	});
}

function fieldError(value: string, label: string, max: number, multiline: boolean) {
	const characters = normalizedCharacters(value);
	const length = characters.length;
	if (length === 0) return `${label}을 입력하세요.`;
	if (length > max) return `${label}은 ${max.toLocaleString('ko-KR')}자 이하로 입력하세요.`;
	if (hasForbiddenCharacter(characters, multiline)) {
		return multiline
			? `${label}에 쓸 수 없는 제어 문자가 있습니다.`
			: `${label}은 줄바꿈·탭 없이 한 줄로 입력하세요.`;
	}
	return undefined;
}

/** 전송 전에 Backend 입력 규칙(제목 1~300자·요약 1~200자 한 줄, 본문 1~20,000자)을 화면에서 먼저 확인한다. */
export function validateNewsContent(content: NewsContent): NewsContentErrors {
	const errors: NewsContentErrors = {
		title: fieldError(content.title, '제목', 300, false),
		summary: fieldError(content.summary, '한 줄 요약', 200, false),
		body: fieldError(content.body, '본문', 20000, true)
	};
	return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

export const newsConflictMessage = '다른 관리자가 먼저 바꿨어요. 새로고침 후 다시 시도하세요.';

const statusMessages: Partial<Record<number, string>> = {
	400: '입력이 규칙에 맞지 않습니다. 제목(300자)과 한 줄 요약(200자)은 한 줄로, 본문은 20,000자 이하로 입력하세요.',
	401: '로그인이 만료되었습니다. 다시 로그인한 뒤 시도하세요.',
	403: '이 작업을 할 관리자 권한이 없습니다.',
	404: '소식을 찾을 수 없습니다. 목록에서 다시 확인하세요.'
};

/**
 * 저장·발행·게시 중단 실패를 운영자가 다음 행동을 알 수 있는 문구로 바꾼다.
 * reload가 true면 최신 글을 다시 읽어야만 다시 시도할 수 있는 revision 충돌이다.
 */
export function newsActionError(error: unknown): { message: string; reload: boolean } {
	if (!(error instanceof ApiError)) {
		return { message: '서버에 연결하지 못했습니다. 네트워크를 확인하세요.', reload: false };
	}
	if (error.code === 'NEWS003') return { message: newsConflictMessage, reload: true };
	const message =
		error.code === 'NEWS004'
			? '발행한 적 없는 초안은 게시 중단할 수 없습니다.'
			: (statusMessages[error.status] ?? error.message);
	return { message, reload: false };
}

/** 사용자 웹 주소가 설정돼 있으면 공개 글 링크를, 없으면 경로만 돌려준다. */
export function publicNewsLink(baseUrl: string, id: string): { href: string | null; text: string } {
	const path = `/news/${encodeURIComponent(id)}`;
	return baseUrl
		? { href: `${baseUrl}${path}`, text: `${baseUrl}${path}` }
		: { href: null, text: path };
}

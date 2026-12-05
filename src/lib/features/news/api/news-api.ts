import { getJson, patchJson, postJson } from '$lib/api/http-client';
import type {
	AdminNews,
	AdminNewsListItem,
	AdminNewsListQuery,
	AdminNewsPage,
	NewsContent
} from '../domain/news';

type Fetch = typeof fetch;

const PATH = '/v1/admin/news';

type WithNumericId<T> = Omit<T, 'id'> & { id: string | number };
type AdminNewsDto = WithNumericId<AdminNews>;
type AdminNewsPageDto = Omit<AdminNewsPage, 'items'> & {
	items: WithNumericId<AdminNewsListItem>[];
	hasNext: boolean;
};

/** 초안·발행·게시 중단 글을 최근 수정 순으로 조회한다. 고르지 않은 filter는 보내지 않는다. */
export async function getAdminNewsList(
	fetcher: Fetch,
	query: AdminNewsListQuery
): Promise<AdminNewsPage> {
	const searchParams = new URLSearchParams({ page: String(query.page), size: String(query.size) });
	if (query.status) searchParams.set('status', query.status);
	if (query.category) searchParams.set('category', query.category);
	const dto = await getJson<AdminNewsPageDto>(fetcher, PATH, searchParams);
	const { page, size, totalElements, totalPages } = dto;
	return { items: dto.items.map(withStringId), page, size, totalElements, totalPages };
}

/** 공개 여부와 관계없이 수정 화면에 필요한 본문과 revision을 읽는다. */
export async function getAdminNews(fetcher: Fetch, id: string): Promise<AdminNews> {
	return withStringId(await getJson<AdminNewsDto>(fetcher, newsPath(id)));
}

/** 비공개 초안을 만든다. 발행이나 알림은 시작하지 않는다. */
export async function createAdminNews(fetcher: Fetch, content: NewsContent): Promise<AdminNews> {
	return withStringId(await postJson<AdminNewsDto>(fetcher, PATH, content));
}

/** 화면이 읽은 revision을 기준으로 글 내용을 통째로 바꾼다. 다른 관리자가 먼저 바꿨으면 409 NEWS003이다. */
export async function updateAdminNews(
	fetcher: Fetch,
	id: string,
	expectedRevision: number,
	content: NewsContent
): Promise<AdminNews> {
	return withStringId(
		await patchJson<AdminNewsDto>(fetcher, newsPath(id), { expectedRevision, ...content })
	);
}

/** 글을 공개하거나(publish) 공개를 멈춘다(unpublish). 이미 그 상태면 Backend가 현재 상태를 그대로 돌려준다. */
export async function changeAdminNewsPublication(
	fetcher: Fetch,
	id: string,
	expectedRevision: number,
	action: 'publish' | 'unpublish'
): Promise<AdminNews> {
	return withStringId(
		await postJson<AdminNewsDto>(fetcher, `${newsPath(id)}/${action}`, { expectedRevision })
	);
}

function newsPath(id: string): string {
	return `${PATH}/${encodeURIComponent(id)}`;
}

/** Backend 숫자 ID를 화면 경로에서 쓰는 문자열 ID로 바꾼다. */
function withStringId<T extends { id: string | number }>(dto: T): T & { id: string } {
	return { ...dto, id: String(dto.id) };
}

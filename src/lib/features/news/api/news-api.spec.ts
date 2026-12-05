import { describe, expect, it, vi } from 'vitest';
import {
	changeAdminNewsPublication,
	createAdminNews,
	getAdminNews,
	getAdminNewsList,
	updateAdminNews
} from './news-api';

const content = {
	category: 'NOTICE',
	title: '점검 안내',
	summary: '12월 점검',
	body: '# 본문'
} as const;
const newsDto = {
	...content,
	id: 7,
	status: 'DRAFT',
	revision: 3,
	firstPublishedAt: null,
	publishedAt: null,
	unpublishedAt: null,
	updatedAt: '2026-12-01T10:00:00+09:00'
};

function fetchResponse(data: unknown) {
	return vi.fn(
		async () => new Response(JSON.stringify({ isSuccess: true, data }), { status: 200 })
	) as unknown as typeof fetch;
}

describe('admin news API', () => {
	it('sends only chosen filters with the page and maps ids to strings', async () => {
		const fetcher = fetchResponse({
			items: [newsDto],
			...{ page: 1, size: 20, totalElements: 21, totalPages: 2, hasNext: false }
		});
		const query = { status: 'PUBLISHED', category: null, page: 1, size: 20 } as const;

		await expect(getAdminNewsList(fetcher, query)).resolves.toMatchObject({
			page: 1,
			totalElements: 21,
			items: [{ id: '7' }]
		});
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/news?page=1&size=20&status=PUBLISHED',
			expect.objectContaining({ method: 'GET' })
		);
	});

	type Call = (fetcher: typeof fetch) => Promise<unknown>;
	it.each<[string, string, unknown, Call]>([
		['GET', '/7', undefined, (f) => getAdminNews(f, '7')],
		['POST', '', content, (f) => createAdminNews(f, content)],
		[
			'PATCH',
			'/7',
			{ expectedRevision: 3, ...content },
			(f) => updateAdminNews(f, '7', 3, content)
		],
		[
			'POST',
			'/7/publish',
			{ expectedRevision: 3 },
			(f) => changeAdminNewsPublication(f, '7', 3, 'publish')
		],
		[
			'POST',
			'/7/unpublish',
			{ expectedRevision: 3 },
			(f) => changeAdminNewsPublication(f, '7', 3, 'unpublish')
		]
	])('%s /v1/admin/news%s sends the contract body once', async (method, path, body, call) => {
		const fetcher = fetchResponse(newsDto);
		await expect(call(fetcher)).resolves.toMatchObject({ id: '7', revision: 3 });
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			`/api/v1/admin/news${path}`,
			expect.objectContaining({ method, body: body && JSON.stringify(body) })
		);
	});
});

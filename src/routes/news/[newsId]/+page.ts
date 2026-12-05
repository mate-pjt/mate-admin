import { toLoadError } from '$lib/api/load-error';
import { getAdminNews } from '$lib/features/news/api/news-api';
import type { PageLoad } from './$types';

/** URL의 글 ID로 수정 화면에 필요한 최신 내용과 revision을 읽는다. */
export const load: PageLoad = async ({ fetch, params }) => {
	try {
		return { news: await getAdminNews(fetch, params.newsId), loadError: null };
	} catch (error) {
		return {
			news: null,
			loadError: toLoadError(error, {
				notFound: {
					title: '메이트 소식을 찾을 수 없습니다.',
					description: '목록에서 글이 남아 있는지 다시 확인해주세요.'
				}
			})
		};
	}
};

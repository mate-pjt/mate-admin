import { toLoadError } from '$lib/api/load-error';
import { getBidNoticeManagement } from '$lib/features/bid-notices/api/admin-bid-notice-api';
import { getBidNotice } from '$lib/features/bid-notices/api/bid-notice-api';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ fetch, params }) => {
	const [noticeResult, managementResult] = await Promise.allSettled([
		getBidNotice(fetch, params.noticeId),
		getBidNoticeManagement(fetch, params.noticeId)
	]);

	if (noticeResult.status === 'rejected') {
		return {
			notice: null,
			management: null,
			managementError: null,
			loadError: toLoadError(noticeResult.reason, {
				notFound: {
					title: '공고를 찾을 수 없습니다.',
					description: '삭제되었거나 잘못된 공고 ID입니다.'
				}
			})
		};
	}

	return {
		notice: noticeResult.value,
		management: managementResult.status === 'fulfilled' ? managementResult.value : null,
		managementError:
			managementResult.status === 'rejected'
				? {
						...toLoadError(managementResult.reason),
						title: '관리 요약을 불러오지 못했습니다.'
					}
				: null,
		loadError: null
	};
};

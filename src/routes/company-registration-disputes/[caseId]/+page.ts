import { toLoadError } from '$lib/api/load-error';
import { getCompanyRegistrationDispute } from '$lib/features/company-registration-disputes/api/company-registration-dispute-api';
import type { PageLoad } from './$types';

/** 외부 주소 주입을 막고 회사 등록 분쟁 목록의 filter query만 복귀 주소로 허용한다. */
function safeListHref(rawValue: string | null, currentUrl: URL): string {
	if (!rawValue) return '/company-registration-disputes';
	try {
		const target = new URL(rawValue, currentUrl.origin);
		return target.origin === currentUrl.origin &&
			target.pathname === '/company-registration-disputes'
			? `${target.pathname}${target.search}`
			: '/company-registration-disputes';
	} catch {
		return '/company-registration-disputes';
	}
}

/** URL의 사건 ID로 상세 section을 한 번에 조회하고 route 전용 404 문구를 제공한다. */
export const load: PageLoad = async ({ fetch, params, url }) => {
	const listHref = safeListHref(url.searchParams.get('returnTo'), url);
	try {
		return {
			detail: await getCompanyRegistrationDispute(fetch, params.caseId),
			listHref,
			loadError: null
		};
	} catch (error) {
		return {
			detail: null,
			listHref,
			loadError: toLoadError(error, {
				notFound: {
					title: '회사 등록 분쟁 사건을 찾을 수 없습니다.',
					description: '삭제되었거나 접근할 수 없는 사건인지 확인해주세요.'
				}
			})
		};
	}
};

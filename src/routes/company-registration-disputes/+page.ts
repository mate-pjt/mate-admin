import { toLoadError } from '$lib/api/load-error';
import { getCompanyRegistrationDisputes } from '$lib/features/company-registration-disputes/api/company-registration-dispute-api';
import type {
	CompanyRegistrationDisputeReviewReason,
	CompanyRegistrationDisputeScope
} from '$lib/features/company-registration-disputes/domain/company-registration-dispute';
import { parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';

const scopes = new Set<CompanyRegistrationDisputeScope>(['ACTION_REQUIRED', 'COMPLETED']);
const reasons = new Set<CompanyRegistrationDisputeReviewReason>([
	'APPEAL_SUBMITTED',
	'VERIFIED_COMPANY_RESPONSE_OVERDUE'
]);

/** 공유 가능한 목록 조건을 URL에서 읽고 Backend의 처리 대기열 또는 완료 이력을 조회한다. */
export const load: PageLoad = async ({ fetch, url }) => {
	const scopeValue = url.searchParams.get('scope') as CompanyRegistrationDisputeScope | null;
	const reasonValue = url.searchParams.get(
		'reviewReason'
	) as CompanyRegistrationDisputeReviewReason | null;
	const query = {
		scope: scopeValue && scopes.has(scopeValue) ? scopeValue : ('ACTION_REQUIRED' as const),
		reviewReason: reasonValue && reasons.has(reasonValue) ? reasonValue : null,
		page: parsePageIndex(url.searchParams.get('page')),
		size: 20
	};

	try {
		return {
			query,
			listHref: `${url.pathname}${url.search}`,
			page: await getCompanyRegistrationDisputes(fetch, query),
			loadError: null
		};
	} catch (error) {
		return {
			query,
			listHref: `${url.pathname}${url.search}`,
			page: null,
			loadError: toLoadError(error)
		};
	}
};

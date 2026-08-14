import { error } from '@sveltejs/kit';
import { getBidCompany } from '$lib/features/bid-companies/mock/bid-company-mock';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const company = getBidCompany(params.companyId);
	if (!company) error(404, '입찰 분석업체를 찾을 수 없습니다.');
	return { company };
};

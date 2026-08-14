import { clientCompanies } from '$lib/features/client-companies/mock/client-company-mock';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const status = url.searchParams.get('status') ?? '';
	const region = url.searchParams.get('region') ?? '';
	const keyword = (url.searchParams.get('keyword') ?? '').trim().toLowerCase();
	const page = parsePageIndex(url.searchParams.get('page'));
	const filtered = clientCompanies.filter(
		(company) =>
			(!status || company.status === status) &&
			(!region || company.preferredRegions.includes(region)) &&
			(!keyword ||
				`${company.id} ${company.name} ${company.businessNumber} ${company.representativeName} ${company.industries.join(' ')} ${company.licenses.join(' ')}`
					.toLowerCase()
					.includes(keyword))
	);
	const pagination = paginateItems(filtered, page);

	return {
		companies: pagination.items,
		pagination,
		summary: {
			total: clientCompanies.length,
			active: clientCompanies.filter((company) => company.status === 'ACTIVE').length,
			review: clientCompanies.filter((company) => company.status === 'PENDING_REVIEW').length
		},
		query: { status, region, keyword, page: pagination.page }
	};
};

import { bidCompanies } from '$lib/features/bid-companies/mock/bid-company-mock';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const status = url.searchParams.get('status') ?? '';
	const verification = url.searchParams.get('verification') ?? '';
	const serviceType = url.searchParams.get('serviceType') ?? '';
	const region = url.searchParams.get('region') ?? '';
	const keyword = (url.searchParams.get('keyword') ?? '').trim().toLowerCase();
	const page = parsePageIndex(url.searchParams.get('page'));
	const filtered = bidCompanies.filter(
		(company) =>
			(!status || company.status === status) &&
			(!verification || company.verification === verification) &&
			(!serviceType || company.serviceTypes.includes(serviceType as never)) &&
			(!region || company.managedRegions.includes(region)) &&
			(!keyword ||
				`${company.id} ${company.name} ${company.businessNumber} ${company.representativeName} ${company.specialties.join(' ')}`
					.toLowerCase()
					.includes(keyword))
	);
	const pagination = paginateItems(filtered, page);
	return {
		companies: pagination.items,
		pagination,
		query: { status, verification, serviceType, region, keyword, page: pagination.page }
	};
};

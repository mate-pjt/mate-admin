import { error } from '@sveltejs/kit';
import { getClientCompany } from '$lib/features/client-companies/mock/client-company-mock';
import type { PageLoad } from './$types';

const tabs = ['overview', 'notices', 'recommendations'] as const;

export const load: PageLoad = ({ params, url }) => {
	const company = getClientCompany(params.companyId);
	if (!company) error(404, '시공회사를 찾을 수 없습니다.');
	const requestedTab = url.searchParams.get('tab');
	const tab = tabs.find((candidate) => candidate === requestedTab) ?? 'overview';
	return {
		company: {
			...company,
			noticeActivities: company.noticeActivities.filter((activity) =>
				['VIEWED', 'SAVED'].includes(activity.stage)
			)
		},
		tab
	};
};

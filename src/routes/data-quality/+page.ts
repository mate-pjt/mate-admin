import { dataQualityIssues } from '$lib/features/data-quality/mock/data-quality-mock';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';
export const load: PageLoad = ({ url }) => {
	const severity = url.searchParams.get('severity') ?? '';
	const status = url.searchParams.get('status') ?? 'OPEN';
	const rule = url.searchParams.get('rule') ?? '';
	const page = parsePageIndex(url.searchParams.get('page'));
	const filtered = dataQualityIssues.filter(
		(item) =>
			(!severity || item.severity === severity) &&
			(!status || item.status === status) &&
			(!rule || item.ruleCode === rule)
	);
	const pagination = paginateItems(filtered, page);
	return {
		issues: pagination.items,
		pagination,
		query: { severity, status, rule, page: pagination.page },
		rules: [...new Map(dataQualityIssues.map((item) => [item.ruleCode, item.ruleName])).entries()]
	};
};

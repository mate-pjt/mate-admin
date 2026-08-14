import { error } from '@sveltejs/kit';
import { getLicenseMappingCandidate } from '$lib/features/license-mappings/mock/license-mapping-mock';
import type { PageLoad } from './$types';
export const load: PageLoad = ({ params }) => {
	const candidate = getLicenseMappingCandidate(params.mappingId);
	if (!candidate) error(404, '업종·면허 매핑 후보를 찾을 수 없습니다.');
	return { candidate };
};

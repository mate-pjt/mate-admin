import { toLoadError } from '$lib/api/load-error';
import { getRegionMapping } from '$lib/features/region-mappings/api/region-mapping-api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	try {
		return { mapping: await getRegionMapping(fetch, params.mappingId), loadError: null };
	} catch (error) {
		return {
			mapping: null,
			loadError: toLoadError(error, {
				notFound: {
					title: '지역 매핑을 찾을 수 없습니다.',
					description: '삭제되었거나 잘못된 매핑 ID입니다.'
				}
			})
		};
	}
};

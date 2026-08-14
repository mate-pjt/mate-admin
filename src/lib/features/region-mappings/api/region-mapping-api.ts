import { getJson, postJson } from '$lib/api/http-client';
import type {
	RegionMappingDetail,
	RegionMappingPage,
	RegionMappingSummary
} from '../domain/region-mapping';

type Fetch = typeof fetch;
type Identifier = string | number;

const PATH = '/v1/admin/region-search-mappings';

interface SummaryDto extends Omit<RegionMappingSummary, 'id' | 'searchRegion' | 'targetRegion'> {
	mappingId: Identifier;
	searchRegion: Omit<RegionMappingSummary['searchRegion'], 'id'> & { id: Identifier };
	targetRegion: Omit<RegionMappingSummary['targetRegion'], 'id'> & { id: Identifier };
}

interface DetailDto
	extends Omit<RegionMappingDetail, keyof RegionMappingSummary | 'evidences'>, SummaryDto {
	evidences: Array<
		Omit<RegionMappingDetail['evidences'][number], 'id'> & { evidenceId: Identifier }
	>;
}

interface PageDto extends Omit<RegionMappingPage, 'items'> {
	items: SummaryDto[];
}

const mapSummary = (dto: SummaryDto): RegionMappingSummary => ({
	...dto,
	id: String(dto.mappingId),
	searchRegion: { ...dto.searchRegion, id: String(dto.searchRegion.id) },
	targetRegion: { ...dto.targetRegion, id: String(dto.targetRegion.id) }
});

const mapDetail = (dto: DetailDto): RegionMappingDetail => ({
	...mapSummary(dto),
	sourceDetail: dto.sourceDetail,
	note: dto.note,
	evidences: dto.evidences.map((item) => ({ ...item, id: String(item.evidenceId) }))
});

export async function getRegionMappings(fetcher: Fetch, page = 0): Promise<RegionMappingPage> {
	const query = new URLSearchParams({
		reviewStatus: 'NEEDS_REVIEW',
		page: String(page),
		size: '20'
	});
	const dto = await getJson<PageDto>(fetcher, PATH, query);
	return { ...dto, items: dto.items.map(mapSummary) };
}

export async function getRegionMapping(fetcher: Fetch, id: string): Promise<RegionMappingDetail> {
	return mapDetail(await getJson<DetailDto>(fetcher, `${PATH}/${encodeURIComponent(id)}`));
}

export async function approveRegionMapping(
	fetcher: Fetch,
	id: string,
	reason: string
): Promise<RegionMappingDetail> {
	return mapDetail(
		await postJson<DetailDto>(fetcher, `${PATH}/${encodeURIComponent(id)}/approval`, {
			reason
		})
	);
}

export async function rejectRegionMapping(
	fetcher: Fetch,
	id: string,
	reason: string
): Promise<RegionMappingDetail> {
	return mapDetail(
		await postJson<DetailDto>(fetcher, `${PATH}/${encodeURIComponent(id)}/rejection`, {
			reason
		})
	);
}

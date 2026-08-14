import type { PageLoad } from './$types';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';

const incidents = [
	{
		id: 'INC-20260805-07',
		severity: 'CRITICAL',
		title: '나라장터 면허 제한 원문 수집 실패율 증가',
		source: 'LICENSE_LIMIT',
		status: 'OPEN',
		detectedAt: '2026-08-05T11:17:00+09:00',
		updatedAt: '2026-08-05T11:31:00+09:00',
		affected: 38,
		owner: '이운영',
		notification: 'DELIVERED',
		runId: 'CR-20260805-1110'
	},
	{
		id: 'INC-20260805-06',
		severity: 'WARNING',
		title: '기초금액 보강 대기 30분 초과',
		source: 'BASE_AMOUNT',
		status: 'INVESTIGATING',
		detectedAt: '2026-08-05T10:42:00+09:00',
		updatedAt: '2026-08-05T11:28:00+09:00',
		affected: 11,
		owner: '김관리',
		notification: 'DELIVERED',
		runId: 'CR-20260805-1040'
	},
	{
		id: 'INC-20260804-19',
		severity: 'WARNING',
		title: '지역 매핑 검토 큐 임계값 초과',
		source: 'PARTICIPATION_REGION',
		status: 'RESOLVED',
		detectedAt: '2026-08-04T16:08:00+09:00',
		updatedAt: '2026-08-04T17:12:00+09:00',
		affected: 24,
		owner: '박검수',
		notification: 'ACKNOWLEDGED',
		runId: 'CR-20260804-1600'
	},
	{
		id: 'INC-20260804-15',
		severity: 'INFO',
		title: '공고 증분 수집 실행 지연',
		source: 'NOTICE',
		status: 'RESOLVED',
		detectedAt: '2026-08-04T09:21:00+09:00',
		updatedAt: '2026-08-04T09:37:00+09:00',
		affected: 0,
		owner: '자동 복구',
		notification: 'SUPPRESSED',
		runId: 'CR-20260804-0920'
	}
];

export const load: PageLoad = ({ url }) => {
	const status = url.searchParams.get('status') ?? '';
	const severity = url.searchParams.get('severity') ?? '';
	const page = parsePageIndex(url.searchParams.get('page'));
	const filtered = incidents.filter(
		(item) => (!status || item.status === status) && (!severity || item.severity === severity)
	);
	const pagination = paginateItems(filtered, page);
	return {
		incidents: pagination.items,
		pagination,
		query: { status, severity, page: pagination.page }
	};
};

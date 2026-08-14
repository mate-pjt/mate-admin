import type { PageLoad } from './$types';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';

const administrators = [
	{
		id: 'ADM-001',
		name: '김관리',
		email: 'admin@mate.co.kr',
		role: '최고 관리자',
		status: 'ACTIVE',
		lastLoginAt: '2026-08-05T11:18:00+09:00',
		mfa: true
	},
	{
		id: 'ADM-002',
		name: '이운영',
		email: 'operator@mate.co.kr',
		role: '운영 관리자',
		status: 'ACTIVE',
		lastLoginAt: '2026-08-05T09:02:00+09:00',
		mfa: true
	},
	{
		id: 'ADM-003',
		name: '박검수',
		email: 'reviewer@mate.co.kr',
		role: '데이터 검토자',
		status: 'ACTIVE',
		lastLoginAt: '2026-08-04T17:51:00+09:00',
		mfa: false
	},
	{
		id: 'ADM-004',
		name: '최지원',
		email: 'support@mate.co.kr',
		role: '조회 전용',
		status: 'INVITED',
		lastLoginAt: null,
		mfa: false
	}
];

export const load: PageLoad = ({ url }) => {
	const status = url.searchParams.get('status') ?? '';
	const keyword = (url.searchParams.get('keyword') ?? '').toLowerCase();
	const page = parsePageIndex(url.searchParams.get('page'));
	const filtered = administrators.filter(
		(admin) =>
			(!status || admin.status === status) &&
			(!keyword || `${admin.name} ${admin.email} ${admin.role}`.toLowerCase().includes(keyword))
	);
	const pagination = paginateItems(filtered, page);
	return {
		administrators: pagination.items,
		pagination,
		query: { status, keyword, page: pagination.page }
	};
};

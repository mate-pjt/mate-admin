import type { BidCompany } from '../domain/bid-company';

export const bidCompanies: BidCompany[] = [
	{
		id: 'BC-1001',
		name: '브이원 비드',
		businessNumber: '3058178663',
		representativeName: '김용찬',
		status: 'ACTIVE',
		verification: 'VERIFIED',
		profileVisible: true,
		serviceTypes: ['GENERAL', 'SPECIALIZED'],
		specialties: ['토목', '건축', '금속창호'],
		managedRegions: ['서울', '경기', '충청'],
		address: '서울특별시 서초구 서초동',
		employeeScale: '중·소기업',
		establishedYear: 2009,
		website: 'https://example.com/vone',
		averageFeeRate: 1.5,
		feeIncludesTax: true,
		recentWinCount: 48,
		recentAnalysisCount: 312,
		activeContractCount: 27,
		reportCount: 0,
		responseRate: 98.4,
		averageResponseMinutes: 12,
		joinedAt: '2026-04-06T09:00:00+09:00',
		updatedAt: '2026-08-05T10:22:00+09:00',
		contact: { name: '박상담', email: 'support@vone.example', phone: '02-555-1001' },
		documents: [
			{
				id: 'DOC-11',
				type: 'BUSINESS_REGISTRATION',
				name: '사업자등록증',
				status: 'VERIFIED',
				registeredAt: '2026-04-06T09:10:00+09:00',
				expiresAt: null
			},
			{
				id: 'DOC-12',
				type: 'PERFORMANCE_CERTIFICATE',
				name: '최근 3년 낙찰 실적 증명',
				status: 'VERIFIED',
				registeredAt: '2026-04-06T09:12:00+09:00',
				expiresAt: '2027-04-05T23:59:59+09:00'
			},
			{
				id: 'DOC-13',
				type: 'BANK_ACCOUNT',
				name: '정산 계좌 확인서',
				status: 'VERIFIED',
				registeredAt: '2026-04-06T09:15:00+09:00',
				expiresAt: null
			}
		]
	},
	{
		id: 'BC-1002',
		name: '비드아웃',
		businessNumber: '2148891023',
		representativeName: '이도형',
		status: 'ACTIVE',
		verification: 'VERIFIED',
		profileVisible: true,
		serviceTypes: ['GENERAL', 'SPECIALIZED'],
		specialties: ['토목', '금속창호'],
		managedRegions: ['서울', '경기'],
		address: '서울특별시 서초구 방배동',
		employeeScale: '중·소기업',
		establishedYear: 2012,
		website: 'https://example.com/bidout',
		averageFeeRate: 1.8,
		feeIncludesTax: true,
		recentWinCount: 72,
		recentAnalysisCount: 401,
		activeContractCount: 31,
		reportCount: 1,
		responseRate: 96.1,
		averageResponseMinutes: 18,
		joinedAt: '2026-04-12T11:30:00+09:00',
		updatedAt: '2026-08-05T09:48:00+09:00',
		contact: { name: '최지원', email: 'hello@bidout.example', phone: '02-555-1002' },
		documents: [
			{
				id: 'DOC-21',
				type: 'BUSINESS_REGISTRATION',
				name: '사업자등록증',
				status: 'VERIFIED',
				registeredAt: '2026-04-12T11:40:00+09:00',
				expiresAt: null
			},
			{
				id: 'DOC-22',
				type: 'PERFORMANCE_CERTIFICATE',
				name: '낙찰 실적 증명',
				status: 'VERIFIED',
				registeredAt: '2026-04-12T11:42:00+09:00',
				expiresAt: '2027-04-11T23:59:59+09:00'
			}
		]
	},
	{
		id: 'BC-1003',
		name: '스퀘어 비드',
		businessNumber: '3148120044',
		representativeName: '정세훈',
		status: 'PENDING_REVIEW',
		verification: 'IN_REVIEW',
		profileVisible: false,
		serviceTypes: ['GENERAL'],
		specialties: ['토목', '전기'],
		managedRegions: ['대전', '충청'],
		address: '대전광역시 서구 둔산동',
		employeeScale: '중·소기업',
		establishedYear: 2018,
		website: null,
		averageFeeRate: 1.65,
		feeIncludesTax: true,
		recentWinCount: 20,
		recentAnalysisCount: 96,
		activeContractCount: 0,
		reportCount: 0,
		responseRate: 0,
		averageResponseMinutes: 0,
		joinedAt: '2026-08-04T14:20:00+09:00',
		updatedAt: '2026-08-05T11:02:00+09:00',
		contact: { name: '한미래', email: 'manager@squarebid.example', phone: '042-555-1003' },
		documents: [
			{
				id: 'DOC-31',
				type: 'BUSINESS_REGISTRATION',
				name: '사업자등록증',
				status: 'VERIFIED',
				registeredAt: '2026-08-04T14:30:00+09:00',
				expiresAt: null
			},
			{
				id: 'DOC-32',
				type: 'PERFORMANCE_CERTIFICATE',
				name: '낙찰 실적 증명',
				status: 'IN_REVIEW',
				registeredAt: '2026-08-04T14:32:00+09:00',
				expiresAt: null
			},
			{
				id: 'DOC-33',
				type: 'CORPORATE_REGISTRY',
				name: '법인 등기부등본',
				status: 'IN_REVIEW',
				registeredAt: '2026-08-04T14:34:00+09:00',
				expiresAt: '2026-11-03T23:59:59+09:00'
			}
		]
	},
	{
		id: 'BC-1004',
		name: '비드큐',
		businessNumber: '1208813317',
		representativeName: '오성민',
		status: 'HIDDEN',
		verification: 'EXPIRED',
		profileVisible: false,
		serviceTypes: ['SPECIALIZED'],
		specialties: ['금속창호', '지붕건축물조립'],
		managedRegions: ['대전', '충청'],
		address: '서울특별시 동작구 사당동',
		employeeScale: '중·소기업',
		establishedYear: 2004,
		website: 'https://example.com/bidq',
		averageFeeRate: 1.1,
		feeIncludesTax: true,
		recentWinCount: 24,
		recentAnalysisCount: 144,
		activeContractCount: 3,
		reportCount: 2,
		responseRate: 88.2,
		averageResponseMinutes: 46,
		joinedAt: '2026-03-18T10:00:00+09:00',
		updatedAt: '2026-08-03T17:11:00+09:00',
		contact: { name: '유고객', email: 'cs@bidq.example', phone: '02-555-1004' },
		documents: [
			{
				id: 'DOC-41',
				type: 'BUSINESS_REGISTRATION',
				name: '사업자등록증',
				status: 'VERIFIED',
				registeredAt: '2026-03-18T10:10:00+09:00',
				expiresAt: null
			},
			{
				id: 'DOC-42',
				type: 'PERFORMANCE_CERTIFICATE',
				name: '낙찰 실적 증명',
				status: 'EXPIRED',
				registeredAt: '2026-03-18T10:12:00+09:00',
				expiresAt: '2026-07-31T23:59:59+09:00'
			}
		]
	},
	{
		id: 'BC-1005',
		name: '케이제이이비',
		businessNumber: '2208898120',
		representativeName: '문경호',
		status: 'SUSPENDED',
		verification: 'VERIFIED',
		profileVisible: false,
		serviceTypes: ['SPECIALIZED'],
		specialties: ['건축'],
		managedRegions: ['서울', '경기'],
		address: '서울특별시 마포구 합정동',
		employeeScale: '소기업',
		establishedYear: 2016,
		website: null,
		averageFeeRate: 1.3,
		feeIncludesTax: true,
		recentWinCount: 40,
		recentAnalysisCount: 188,
		activeContractCount: 0,
		reportCount: 4,
		responseRate: 82.5,
		averageResponseMinutes: 58,
		joinedAt: '2026-02-11T09:00:00+09:00',
		updatedAt: '2026-08-01T15:32:00+09:00',
		contact: { name: '송민석', email: 'help@kjeb.example', phone: '02-555-1005' },
		documents: [
			{
				id: 'DOC-51',
				type: 'BUSINESS_REGISTRATION',
				name: '사업자등록증',
				status: 'VERIFIED',
				registeredAt: '2026-02-11T09:10:00+09:00',
				expiresAt: null
			}
		]
	}
];

export const getBidCompany = (id: string) =>
	bidCompanies.find((company) => company.id === id) ?? null;

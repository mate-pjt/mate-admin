import type { LicenseMappingCandidate } from '../domain/license-mapping';

export const licenseMappingCandidates: LicenseMappingCandidate[] = [
	{
		id: 'LM-1042',
		rawName: '정보통신공사업(구내통신)',
		sourceNoticeNo: '20260805001-00',
		sourceText:
			'정보통신공사업법에 의한 정보통신공사업 등록업체로서 구내통신 설비공사 수행이 가능한 자',
		groupOperator: 'AND',
		status: 'NEEDS_REVIEW',
		reason: 'AMBIGUOUS_NAME',
		occurrenceCount: 14,
		firstSeenAt: '2026-07-18T09:12:00+09:00',
		lastSeenAt: '2026-08-05T11:20:00+09:00',
		candidates: [
			{ code: '0036', name: '정보통신공사업', score: 0.94, evidence: '표준 업종명 완전 포함' },
			{ code: '6201', name: '구내통신사업', score: 0.67, evidence: '괄호 안 세부 표현 유사' }
		]
	},
	{
		id: 'LM-1041',
		rawName: '시설물 유지관리업',
		sourceNoticeNo: '20260804077-01',
		sourceText: '시설물 유지관리업 또는 건축공사업을 등록한 업체',
		groupOperator: 'OR',
		status: 'NEEDS_REVIEW',
		reason: 'SOURCE_CHANGED',
		occurrenceCount: 8,
		firstSeenAt: '2026-08-01T14:03:00+09:00',
		lastSeenAt: '2026-08-05T10:02:00+09:00',
		candidates: [
			{
				code: '4993',
				name: '건축공사업',
				score: 0.71,
				evidence: '업종 전환 규정과 원문 OR 조건 확인 필요'
			}
		]
	},
	{
		id: 'LM-1037',
		rawName: '금속구조물 창호 온실공사업',
		sourceNoticeNo: '20260803012-00',
		sourceText: '금속구조물·창호·온실공사업 면허를 보유한 업체',
		groupOperator: 'AND',
		status: 'APPROVED',
		reason: 'MULTIPLE_CODES',
		occurrenceCount: 36,
		firstSeenAt: '2026-07-11T08:50:00+09:00',
		lastSeenAt: '2026-08-04T17:39:00+09:00',
		candidates: [
			{
				code: '1440',
				name: '금속구조물·창호·온실공사업',
				score: 0.99,
				evidence: '표준 업종명 일치'
			}
		]
	},
	{
		id: 'LM-1029',
		rawName: '소방시설업',
		sourceNoticeNo: '20260802019-00',
		sourceText: '전문소방시설공사업 등록자',
		groupOperator: 'AND',
		status: 'AUTO_MAPPED',
		reason: 'AMBIGUOUS_NAME',
		occurrenceCount: 52,
		firstSeenAt: '2026-06-28T10:22:00+09:00',
		lastSeenAt: '2026-08-04T09:11:00+09:00',
		candidates: [
			{ code: '0037', name: '전문소방시설공사업', score: 0.98, evidence: '원문 상세 표현으로 확정' }
		]
	},
	{
		id: 'LM-1018',
		rawName: '기타 전문공사',
		sourceNoticeNo: '20260801004-00',
		sourceText: '기타 전문공사 면허 보유 업체',
		groupOperator: 'OR',
		status: 'REJECTED',
		reason: 'UNMAPPED',
		occurrenceCount: 2,
		firstSeenAt: '2026-07-29T11:05:00+09:00',
		lastSeenAt: '2026-08-01T11:05:00+09:00',
		candidates: []
	}
];

export const getLicenseMappingCandidate = (id: string) =>
	licenseMappingCandidates.find((item) => item.id === id) ?? null;

import type { DataQualityIssue } from '../domain/data-quality';
export const dataQualityIssues: DataQualityIssue[] = [
	{
		id: 'DQ-8821',
		noticeId: '9002',
		noticeNo: '20260804077-01',
		noticeName: '시청사 별관 전기설비 개선공사',
		ruleCode: 'BASE_AMOUNT_OVERDUE',
		ruleName: '발표 시각 경과 후 기초금액 없음',
		field: 'basePrice',
		severity: 'CRITICAL',
		status: 'OPEN',
		detectedAt: '2026-08-05T10:02:00+09:00',
		value: 'null'
	},
	{
		id: 'DQ-8819',
		noticeId: '9004',
		noticeNo: '20260803012-00',
		noticeName: '광역 통신망 고도화 구축',
		ruleCode: 'LICENSE_UNMAPPED',
		ruleName: '면허 제한 표준 코드 미매핑',
		field: 'licenseRequirements',
		severity: 'WARNING',
		status: 'INVESTIGATING',
		detectedAt: '2026-08-05T09:45:00+09:00',
		value: '시설물 유지관리업'
	},
	{
		id: 'DQ-8812',
		noticeId: '9005',
		noticeNo: '20260802019-00',
		noticeName: '하수처리장 기계설비 교체',
		ruleCode: 'A_VALUE_MISSING',
		ruleName: 'A값 적용 공고의 구성요소 없음',
		field: 'aValue',
		severity: 'CRITICAL',
		status: 'OPEN',
		detectedAt: '2026-08-05T08:31:00+09:00',
		value: 'null'
	},
	{
		id: 'DQ-8799',
		noticeId: '9007',
		noticeNo: '20260801004-00',
		noticeName: '도시공원 조경 정비공사',
		ruleCode: 'REGION_REVIEW',
		ruleName: '참가 지역 매핑 검토 필요',
		field: 'participationRegions',
		severity: 'WARNING',
		status: 'OPEN',
		detectedAt: '2026-08-04T19:22:00+09:00',
		value: '경남 도내'
	},
	{
		id: 'DQ-8781',
		noticeId: '9008',
		noticeNo: '20260731088-00',
		noticeName: '공공청사 냉난방기 유지보수',
		ruleCode: 'ATTACHMENT_EMPTY',
		ruleName: '첨부파일 메타데이터 없음',
		field: 'attachments',
		severity: 'INFO',
		status: 'RESOLVED',
		detectedAt: '2026-08-04T16:15:00+09:00',
		value: '0개'
	}
];

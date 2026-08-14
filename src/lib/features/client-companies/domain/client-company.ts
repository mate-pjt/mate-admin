export type ClientCompanyStatus = 'PENDING_REVIEW' | 'ACTIVE' | 'SUSPENDED';
export type NoticeInterestStage = 'VIEWED' | 'SAVED';

export interface ClientNoticeActivity {
	id: string;
	noticeId: string;
	stage: NoticeInterestStage;
	publicNumber: string;
	title: string;
	organization: string;
	region: string;
	industry: string;
	baseAmount: number | null;
	aValueReady: boolean;
	matchScore: number;
	matchReasons: string[];
	actor: string;
	actedAt: string;
	deadlineAt: string;
}

export interface ClientCompany {
	id: string;
	name: string;
	businessNumber: string;
	representativeName: string;
	status: ClientCompanyStatus;
	address: string;
	employeeScale: string;
	establishedYear: number;
	industries: string[];
	licenses: string[];
	preferredRegions: string[];
	preferredAmountMin: number;
	preferredAmountMax: number;
	keywords: string[];
	excludedKeywords: string[];
	joinedAt: string;
	lastActiveAt: string;
	updatedAt: string;
	noticeActivities: ClientNoticeActivity[];
}

export const clientCompanyStatusLabel: Record<ClientCompanyStatus, string> = {
	PENDING_REVIEW: '가입 심사',
	ACTIVE: '이용 중',
	SUSPENDED: '이용 정지'
};

export const noticeInterestStageLabel: Record<NoticeInterestStage, string> = {
	VIEWED: '조회',
	SAVED: '관심'
};

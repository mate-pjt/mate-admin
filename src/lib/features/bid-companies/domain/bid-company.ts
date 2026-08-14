export type BidCompanyStatus = 'PENDING_REVIEW' | 'ACTIVE' | 'HIDDEN' | 'SUSPENDED';
export type BidCompanyVerification = 'NOT_SUBMITTED' | 'IN_REVIEW' | 'VERIFIED' | 'EXPIRED';
export type BidCompanyServiceType = 'GENERAL' | 'SPECIALIZED';

export interface BidCompanyDocument {
	id: string;
	type: 'BUSINESS_REGISTRATION' | 'PERFORMANCE_CERTIFICATE' | 'CORPORATE_REGISTRY' | 'BANK_ACCOUNT';
	name: string;
	status: 'VERIFIED' | 'IN_REVIEW' | 'REJECTED' | 'EXPIRED';
	registeredAt: string;
	expiresAt: string | null;
}

export interface BidCompany {
	id: string;
	name: string;
	businessNumber: string;
	representativeName: string;
	status: BidCompanyStatus;
	verification: BidCompanyVerification;
	profileVisible: boolean;
	serviceTypes: BidCompanyServiceType[];
	specialties: string[];
	managedRegions: string[];
	address: string;
	employeeScale: string;
	establishedYear: number;
	website: string | null;
	averageFeeRate: number;
	feeIncludesTax: boolean;
	recentWinCount: number;
	recentAnalysisCount: number;
	activeContractCount: number;
	reportCount: number;
	responseRate: number;
	averageResponseMinutes: number;
	joinedAt: string;
	updatedAt: string;
	contact: { name: string; email: string; phone: string };
	documents: BidCompanyDocument[];
}

export const bidCompanyStatusLabel: Record<BidCompanyStatus, string> = {
	PENDING_REVIEW: '가입 심사',
	ACTIVE: '운영 중',
	HIDDEN: '노출 중지',
	SUSPENDED: '이용 정지'
};
export const bidCompanyVerificationLabel: Record<BidCompanyVerification, string> = {
	NOT_SUBMITTED: '서류 미제출',
	IN_REVIEW: '인증 검토',
	VERIFIED: '인증 완료',
	EXPIRED: '인증 만료'
};
export const bidCompanyServiceTypeLabel: Record<BidCompanyServiceType, string> = {
	GENERAL: '종합',
	SPECIALIZED: '전문'
};

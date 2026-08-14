export type QualitySeverity = 'CRITICAL' | 'WARNING' | 'INFO';
export type QualityIssueStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'IGNORED';

export interface DataQualityIssue {
	id: string;
	noticeId: string;
	noticeNo: string;
	noticeName: string;
	ruleCode: string;
	ruleName: string;
	field: string;
	severity: QualitySeverity;
	status: QualityIssueStatus;
	detectedAt: string;
	value: string;
}

export const severityLabel: Record<QualitySeverity, string> = {
	CRITICAL: '심각',
	WARNING: '주의',
	INFO: '정보'
};
export const qualityStatusLabel: Record<QualityIssueStatus, string> = {
	OPEN: '미해결',
	INVESTIGATING: '확인 중',
	RESOLVED: '해결',
	IGNORED: '제외'
};

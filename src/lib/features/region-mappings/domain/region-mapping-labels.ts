import type { StatusTone } from '$lib/ui/status-badge/status-tone';
import type {
	RegionMappingConfidence,
	RegionMappingRelationType,
	RegionMappingReviewStatus,
	RegionMappingSummary
} from './region-mapping';

const REVIEW_STATUS_LABELS: Record<RegionMappingReviewStatus, string> = {
	NEEDS_REVIEW: '검토 필요',
	APPROVED: '승인',
	REJECTED: '거절',
	IGNORED: '제외'
};

const REVIEW_STATUS_TONES: Record<RegionMappingReviewStatus, StatusTone> = {
	NEEDS_REVIEW: 'warning',
	APPROVED: 'success',
	REJECTED: 'danger',
	IGNORED: 'neutral'
};

const RELATION_LABELS: Record<RegionMappingRelationType, string> = {
	RENAMED_OR_RECODED: '명칭·코드 변경',
	MERGED_OR_RECODED: '통합·코드 변경',
	ADMIN_PROMOTION_OR_RECODED: '행정 승격·코드 변경'
};

const CONFIDENCE_LABELS: Record<RegionMappingConfidence, string> = {
	HIGH: '높음',
	MEDIUM: '중간',
	LOW: '낮음'
};

export function regionMappingReviewStatusLabel(value: RegionMappingReviewStatus): string {
	return REVIEW_STATUS_LABELS[value];
}

export function regionMappingReviewStatusTone(value: RegionMappingReviewStatus): StatusTone {
	return REVIEW_STATUS_TONES[value];
}

export function regionMappingRelationLabel(value: RegionMappingRelationType): string {
	return RELATION_LABELS[value];
}

export function regionMappingConfidenceLabel(value: RegionMappingConfidence): string {
	return CONFIDENCE_LABELS[value];
}

export function regionMappingConfidenceTone(value: RegionMappingConfidence): StatusTone {
	return value === 'HIGH' ? 'success' : value === 'MEDIUM' ? 'warning' : 'danger';
}

export function regionMappingApplicationLabel(
	mapping: RegionMappingSummary,
	now = new Date()
): string {
	if (mapping.reviewStatus !== 'APPROVED' || !mapping.autoApply) return '검색 미적용';

	const validity = regionMappingValidityLabel(mapping, now);
	if (validity === '적용 예정') return '검색 적용 예정';
	if (validity === '기간 만료') return '검색 적용 종료';
	return '검색 적용 중';
}

export function regionMappingApplicationTone(
	mapping: RegionMappingSummary,
	now = new Date()
): StatusTone {
	const label = regionMappingApplicationLabel(mapping, now);
	return label === '검색 적용 중' ? 'success' : label === '검색 적용 예정' ? 'info' : 'neutral';
}

export function regionMappingValidityLabel(
	mapping: RegionMappingSummary,
	now = new Date()
): string {
	if (mapping.validFrom && isBeforeEffectiveStart(mapping.validFrom, now)) return '적용 예정';
	if (mapping.validTo && isAfterEffectiveEnd(mapping.validTo, now)) return '기간 만료';
	return '현재 유효';
}

export function regionMappingValidityTone(
	mapping: RegionMappingSummary,
	now = new Date()
): StatusTone {
	const label = regionMappingValidityLabel(mapping, now);
	return label === '현재 유효' ? 'success' : label === '적용 예정' ? 'info' : 'neutral';
}

function isBeforeEffectiveStart(value: string, now: Date): boolean {
	if (isDateOnly(value)) return seoulDateKey(now) < value;
	return now.getTime() < new Date(value).getTime();
}

function isAfterEffectiveEnd(value: string, now: Date): boolean {
	if (isDateOnly(value)) return seoulDateKey(now) > value;
	return now.getTime() > new Date(value).getTime();
}

function isDateOnly(value: string): boolean {
	return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function seoulDateKey(value: Date): string {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: 'Asia/Seoul',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).formatToParts(value);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((item) => item.type === type)?.value ?? '';

	return `${part('year')}-${part('month')}-${part('day')}`;
}

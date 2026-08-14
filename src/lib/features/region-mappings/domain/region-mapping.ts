export type RegionMappingReviewStatus = 'NEEDS_REVIEW' | 'APPROVED' | 'REJECTED' | 'IGNORED';
export type RegionMappingConfidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type RegionMappingRelationType =
	'RENAMED_OR_RECODED' | 'MERGED_OR_RECODED' | 'ADMIN_PROMOTION_OR_RECODED';

export interface RegionRef {
	id: string;
	code: string;
	name: string;
}

export interface RegionMappingSummary {
	id: string;
	mappingVersionId?: string;
	mappingVersion?: string;
	regionMasterVersion?: string;
	revision?: number;
	mappingKey: string;
	searchRegion: RegionRef;
	targetRegion: RegionRef;
	includeDescendants: boolean;
	relationType: RegionMappingRelationType;
	confidence: RegionMappingConfidence;
	reviewStatus: RegionMappingReviewStatus;
	autoApply: boolean;
	validFrom: string | null;
	validTo: string | null;
	source: string;
	evidenceCount: number;
	updatedAt: string;
}

export interface RegionMappingEvidence {
	id: string;
	evidenceNo: number;
	source: string;
	confidence: RegionMappingConfidence;
	relationType: RegionMappingRelationType;
	detail: string;
	sourceFile: string | null;
	sourceRow: number | null;
	linkNumber: string | null;
	oldCode: string | null;
	newCode: string | null;
	successorCode: string | null;
	route: string | null;
	note: string | null;
}

export interface RegionMappingDetail extends RegionMappingSummary {
	sourceDetail: string | null;
	note: string | null;
	evidences: RegionMappingEvidence[];
}

export interface RegionMappingPage {
	items: RegionMappingSummary[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface RegionMappingDatasetSummary {
	mappingVersion: string;
	regionMasterVersion: string;
	mappingGeneratedAt: string;
	mappingAppliedAt: string | null;
	totalCount: number;
	currentAppliedCount: number;
	needsReviewCount: number;
	inactiveCount: number;
	composition: {
		byRelationType: Record<RegionMappingRelationType, number>;
		byConfidence: Record<RegionMappingConfidence, number>;
		includeDescendantsCount: number;
		bySource: Array<{ source: string; count: number }>;
	};
}

export type RegionMappingVersionStatus = 'DRAFT' | 'APPLIED' | 'SUPERSEDED' | 'FAILED';

export interface RegionMappingVersionSummary {
	id: string;
	version: string;
	regionMasterVersion: string;
	status: RegionMappingVersionStatus;
	createdAt: string;
	appliedAt: string | null;
	appliedBy: string | null;
	totalCount: number;
	addedCount: number;
	changedCount: number;
	removedCount: number;
}

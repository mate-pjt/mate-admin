import type {
	CoverageGroupKey,
	CoverageSelection,
	CoverageSlot,
	CoverageWindow
} from './collection-coverage';
import { coverageDayStartNanos } from './collection-coverage-query';

export interface CoverageRequestSelection extends CoverageWindow {
	expectedGroups: CoverageGroupKey[];
}
/** 성공 응답의 서울 날짜 양끝을 UTC 반개구간으로 바꾸며 긴 기간과 미래를 자르지 않는다. */
export function coverageRangeRequestSelection(
	selection: CoverageSelection
): CoverageRequestSelection {
	const start = coverageDayStartNanos(selection.startDate);
	const end = coverageDayStartNanos(selection.endDate) + 86_400_000_000_000n;
	return {
		windowStart: new Date(Number(start / 1_000_000n)).toISOString().replace('.000Z', 'Z'),
		windowEndExclusive: new Date(Number(end / 1_000_000n)).toISOString().replace('.000Z', 'Z'),
		expectedGroups: selection.expectedGroups.map((group) => ({ ...group }))
	};
}
/** 실제 선택 칸과 그 칸에 있는 그룹만 전달하며 관리·완료 구간으로 임의 축소하지 않는다. */
export function coverageSlotRequestSelection(
	slot: CoverageSlot,
	group?: CoverageGroupKey
): CoverageRequestSelection {
	const groups = slot.listCoverage.groups;
	const selected = group
		? groups.filter(
				(candidate) =>
					candidate.sourceOperation === group.sourceOperation &&
					candidate.queryType === group.queryType
			)
		: groups;
	if (selected.length === 0) throw new Error('선택 칸에 조회 그룹이 없습니다.');
	return {
		windowStart: slot.windowStart,
		windowEndExclusive: slot.windowEndExclusive,
		expectedGroups: selected.map(({ sourceOperation, queryType }) => ({
			sourceOperation,
			queryType
		}))
	};
}

/** Backend가 돌려준 선택 identity가 실제 query와 다르면 다른 하위 공고로 대신하지 않고 요청을 실패시킨다. */
export function assertClassificationEcho(
	expectedBidClsfcNo: string | null,
	actualBidClsfcNo: string | null,
	sectionLabel: string
): void {
	if (expectedBidClsfcNo !== actualBidClsfcNo) {
		throw new Error(`${sectionLabel} 분류 identity 응답이 요청과 일치하지 않습니다.`);
	}
}

/** 선택 query 응답에 다른 분류 행이 섞이면 flat 화면에 오표시하지 않고 section 전체를 실패시킨다. */
export function assertSelectedClassificationRows(
	expectedBidClsfcNo: string | null,
	rowIdentities: Array<string | null>,
	sectionLabel: string
): void {
	if (
		expectedBidClsfcNo !== null &&
		rowIdentities.some((identity) => identity !== expectedBidClsfcNo)
	) {
		throw new Error(`${sectionLabel} 분류 identity 응답이 요청과 일치하지 않습니다.`);
	}
}

/** 전체 분류 응답의 모든 행이 상세에서 확정한 catalog 소속인지 확인해 알 수 없는 분류를 숨기지 않는다. */
export function assertKnownClassificationRows(
	knownBidClsfcNos: string[],
	rowIdentities: Array<string | null>,
	sectionLabel: string
): void {
	if (rowIdentities.some((identity) => identity === null || !knownBidClsfcNos.includes(identity))) {
		throw new Error(`${sectionLabel} 응답에 상세 catalog 밖의 분류가 포함되어 있습니다.`);
	}
}

/** 선택 결과 응답은 해당 분류 state 한 행과 그 분류의 회차만 포함해야 참가업체 소유권을 확인할 수 있다. */
export function assertSelectedResultClassification(
	expectedBidClsfcNo: string | null,
	stateIdentities: string[],
	resultIdentities: string[]
): void {
	if (expectedBidClsfcNo === null) return;
	if (
		stateIdentities.length !== 1 ||
		stateIdentities[0] !== expectedBidClsfcNo ||
		resultIdentities.some((identity) => identity !== expectedBidClsfcNo)
	) {
		throw new Error('개찰결과 분류 identity 응답이 요청과 일치하지 않습니다.');
	}
}

/** 참가업체 응답의 공고·결과 resource echo가 요청과 다르면 다른 회차의 page로 채택하지 않는다. */
export function assertParticipantResourceEcho(
	expectedNoticeId: string,
	expectedResultId: string,
	actualNoticeId: string,
	actualResultId: string
): void {
	if (expectedNoticeId !== actualNoticeId || expectedResultId !== actualResultId) {
		throw new Error('참가업체 resource identity 응답이 요청과 일치하지 않습니다.');
	}
}

/** 참가업체 page의 분류·회차 echo가 화면에서 검증한 실제 결과와 같은지 확인한다. */
export function assertParticipantResultIdentity(
	expectedBidClsfcNo: string,
	expectedRbidNo: string,
	actualBidClsfcNo: string,
	actualRbidNo: string
): void {
	if (expectedBidClsfcNo !== actualBidClsfcNo || expectedRbidNo !== actualRbidNo) {
		throw new Error('참가업체 회차 identity 응답이 선택 결과와 일치하지 않습니다.');
	}
}

# MAT-126 Admin 분류별 하위 공고 상세와 section 조회 연결

status: approved
readiness: ready-for-admin-contract-first-implementation
active_track: MAT-126-admin-classification-detail
linear_issue: MAT-126
repository: mate-admin
parent_issue: MAT-112
workflow: implement
phase: approved
baseline: origin/main@ef27758
dependencies: MAT-115(done), MAT-129(done), MAT-132(approved API contract; Backend implementation pending)

## 1. 목적

물품·용역의 실제 `bidClsfcNo`를 하위 공고 identity로 사용하고, 전체 공고와 선택 분류 공고에서 기초금액·구매품목·개찰결과를 혼동 없이 조회한다.

- Admin은 MAT-132에 고정된 wire contract를 기준으로 먼저 구현한다.
- Backend 미구현 기간에는 contract fixture와 focused validation으로 UI·URL·상태 정책을 검증한다.
- MAT-132가 실제 Backend에 반영되기 전에는 real API integration 완료나 MAT-126 merge 준비 완료로 판단하지 않는다.

## 2. 승인된 사용자 흐름

### 목록과 상세 identity

- 목록의 분류 행은 같은 notice route의 `?bidClsfcNo=N` 선택 분류 개요로 진입한다.
- 실제 분류가 2개 이상이면 목록·상세 공통 formatter로 `원본 공고명 [N분류]`를 표시한다.
- 단일 분류는 suffix와 control을 숨기되 실제 번호를 URL과 API 요청에서 제거하지 않는다.
- query 없는 물품·용역 부모 화면은 특정 분류를 임의 선택하지 않는다.
- 공사는 분류 query·control 없이 NOTICE 단위로 표시한다.

### 구매품목

- query 없는 물품·용역 구매품목은 실제 `bidClsfcNo`별 그룹으로 표시한다.
- 그룹마다 분류 기초금액을 한 번만 표시하고 `detailedItemName` 품목을 실제 행으로 표시한다.
- 그룹을 누르면 `?tab=purchase-items&bidClsfcNo=N` 선택 분류 구매품목으로 진입한다.
- 선택 분류 화면은 분류 열·재진입 링크 없이 해당 품목 상세만 표시한다.
- `INLINE_TEXT`, `DOCUMENT_REFERENCE`, `SOURCE_NOT_PROVIDED`와 section loading·error·stale·retry를 Backend 의미대로 격리한다.

### 분류 탐색

- 다중 분류 선택 상세에 `전체 공고 > N분류`와 `분류 변경` control을 표시한다.
- 전체 공고는 `bidClsfcNo`를 제거하되 현재 tab과 `returnTo`를 유지한다.
- 분류 변경은 현재 tab·`returnTo`를 유지하고 modal/result identity와 section pagination만 초기화한다.
- 모바일은 같은 관계를 한 줄 control로 축약한다.

### 개찰·낙찰

- query 없는 전체 화면은 분류당 한 행을 표시하고 가장 큰 실제 `rbidNo` 결과를 대표 상태·낙찰가로 표시한다.
- 결과가 있는 분류 행은 모달을 열고 최신 회차를 기본 선택한다.
- 모달에서 회차별 결과 요약과 참가업체 pagination을 조회한다.
- 결과가 없는 분류도 누락하지 않고 Backend의 분류별 completeness·collection state를 상태 모달로 표시한다.
- 상태 모달은 존재하지 않는 결과·가격·회차·투찰 내역을 만들지 않는다.
- 모달 우측 상단 `해당 분류 상세로 이동`은 실제 선택 분류 route로 새로 진입한다.
- 선택 분류 결과 tab은 모달이 아니라 본문 전체 너비로 최신 결과·회차 선택·투찰 내역을 표시한다.

### URL과 복귀

- 결과 모달: `tab=bid-results&bidClsfcNo=N&bidResultId=ID`
- 결과 없는 상태 모달: `tab=bid-results&bidClsfcNo=N&resultModal=open`
- 선택 분류 상세: `tab=<current>&bidClsfcNo=N`; 모달 전용 query는 제거한다.
- tab 변경·새로고침에서 `bidClsfcNo`와 `returnTo`를 보존한다.
- 실제 상세페이지의 뒤로가기는 부모 공고나 모달이 아니라 항상 `returnTo` 공고 목록으로 이동하고, 없으면 `/bid-notices`를 사용한다.
- 모달은 상세페이지가 아니며 별도 뒤로가기 control 없이 닫기 control로 전체 결과에 복귀한다.

## 3. MAT-132 API 계약

### 공고 상세

`GET /api/v1/bid-notices/{bidNoticeId}?bidClsfcNo={optional}`의 기존 response에 다음을 추가한다.

```ts
type BidNoticeClassificationContext = {
	scope: 'NOTICE' | 'CLASSIFICATION';
	selectedBidClsfcNo: string | null;
	knownClassificationCount: number;
	classifications: Array<{ bidClsfcNo: string }>;
};
```

- `CONSTRUCTION`: NOTICE scope, selected null, count 0, empty list.
- `GOODS | SERVICE`: CLASSIFICATION scope, query가 없어도 전체 canonical 분류 목록.
- query가 있으면 전체 목록은 유지하고 selected identity만 설정.
- 잘못된 분류는 fallback하지 않는다.

### 개찰결과

`GET /api/v1/bid-notices/{bidNoticeId}/bid-results?bidClsfcNo={optional}`의 기존 response에 다음을 추가한다.

```ts
type BidResultClassificationState = {
	bidClsfcNo: string;
	completeness: BidResultCompleteness;
	sectionCollectionState: SectionCollectionState;
};
```

- 전체 query는 상세 context의 모든 분류에 대해 정확히 한 state row를 반환한다.
- 선택 query는 선택 분류 state와 results만 반환한다.
- `RESULTS_AVAILABLE`은 같은 분류의 실제 result가 한 개 이상 존재한다.
- `NOT_PUBLISHED + SUCCEEDED`만 source 확인 결과 없음으로 표시한다.
- `NOT_EVALUATED`은 section state로 수집 전·처리 중·실패를 구분한다.
- notice top-level section state를 개별 분류 실패로 추론하지 않는다.

### 변경하지 않는 endpoint

- `GET /api/v1/bid-notices/{id}/base-amounts?bidClsfcNo=N`
- `GET /api/v1/bid-notices/{id}/purchase-items?bidClsfcNo=N&page=P&size=S`
- `GET /api/v1/bid-notices/{id}/bid-results/{bidResultId}/participants?page=P&size=S`

## 4. 구현 경계

### Domain·API

- 상세 classification context와 result classification state를 domain type 및 mapper에 추가한다.
- 공고 상세·기초금액·구매품목·개찰결과 API client가 optional `bidClsfcNo`를 일관되게 전달한다.
- 구매품목 지원 범위를 `GOODS | SERVICE`로 확장한다.
- 원본 공고명과 분류 수·번호를 받는 공통 표시명 formatter를 둔다.
- classification context, result state, result row를 조합하는 순수 policy helper를 둔다.

### Route·URL state

- layout load가 `bidClsfcNo`를 상세 API에 전달하고 Backend selected identity를 화면의 source of truth로 사용한다.
- page load가 tab, `bidClsfcNo`, `bidResultId`, `resultModal`, section pagination을 검증한다.
- 선택 분류를 기초금액·구매품목·개찰결과 요청 모두에 전달한다.
- 분류·회차 변경 시 해당 section 내부 state만 초기화하고 `returnTo`를 유지한다.
- 새로고침과 직접 진입에서 결과/상태 modal을 복원한다.

### UI

- 상세 header에 표시 identity, 전체/선택 관계와 분류 변경 control을 추가한다.
- 구매품목의 전체 grouped view와 선택 flat view를 분리한다.
- 전체 개찰결과 분류 summary, 결과 modal, 결과 없는 상태 modal을 제공한다.
- 선택 분류 개찰결과는 본문형 회차·참가업체 view를 제공한다.
- desktop/mobile에서 modal, selector, 결과 row와 participant table을 사용할 수 있게 한다.
- section 하나의 loading/error/retry가 다른 section을 가리지 않게 한다.

## 5. allowed_files

- `src/lib/features/bid-notices/domain/**`
- `src/lib/features/bid-notices/api/**`
- `src/lib/features/bid-notices/ui/**`
- `src/routes/bid-notices/[noticeId]/**`
- 관련 fixture와 E2E support
- `implementation_plan.md`

Backend·Pipelines·Frontend 저장소는 수정하지 않는다.

## 6. 구현 단계

1. Domain type, mapper, shared policy와 API query contract를 추가한다.
2. Layout/page load를 classification-aware URL state와 section request로 연결한다.
3. 상세 header·구매품목 전체/선택 UI를 구현한다.
4. 개찰결과 전체 summary·modal·선택 본문 UI를 구현한다.
5. responsive·accessibility·상태 격리와 함수 문서화를 검산한다.
6. focused validation 후 implementation self-audit을 PASS로 완료한다.
7. 독립 Test·Review 피드백을 반영한다.
8. MAT-132 Backend 구현 후 real API integration을 최종 검증한다.

## 7. risk_checks

- 단일 분류에서도 실제 `bidClsfcNo`를 제거하지 않는가.
- query 없는 전체 조회에서 첫 분류를 임의 선택하지 않는가.
- 선택 분류를 세 section 요청에 동일하게 적용하는가.
- 분류 변경이 tab·`returnTo`를 유지하고 modal·내부 pagination만 초기화하는가.
- 결과 없는 분류를 누락하거나 notice 전체 실패로 추론하지 않는가.
- 최신 대표 회차를 문자열이 아닌 실제 `rbidNo` 순서로 선택하는가.
- 모달과 선택 상세 URL이 새로고침에서도 구분되는가.
- 결과 modal 바로가기가 local tab 교체가 아니라 상세 route 재진입인가.
- 상세 뒤로가기가 항상 안전한 목록 URL인가.
- 한 section 실패가 다른 section을 가리지 않는가.

## 8. validation_commands

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm build
git diff --check
```

## 9. 완료와 잔여 gate

- Admin implementation self-audit에 미해결 FAIL이 없다.
- 독립 Test·Review finding을 처리한다.
- MAT-132 wire contract와 fixture가 일치한다.
- Backend 미구현 상태는 real integration blocker로 명시한다.
- MAT-132 실제 API가 준비된 뒤 real notice로 전체/선택/결과 없음·혼합 상태를 재검증해야 merge 준비 완료로 전환할 수 있다.

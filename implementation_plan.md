# MAT-128 Admin 공고 목록 UX·분류별 독립 행 완성

status: approved
readiness: ready
active_track: MAT-128-admin-notice-list-complete
linear_issue: MAT-128
repository: mate-admin
parent_issue: MAT-112
workflow: design
phase: approved
baseline: origin/main@ba39435
implementation_dependency: none
integration_pair: MAT-129
deployment_pair: MAT-129
contract_id: MAT-128-MAT-129/admin-bid-notice-flat-row/v1

## 1. 목적

관리자가 공고 목록에서 금액 종류와 Backend 수집·가용성 상태를 혼동하지 않고, 실제 입찰분류별 공고 행을 이미지와 같은 독립 행으로 조회할 수 있는 목록 화면을 완성한다.

- 기초금액·추정가격·예산 계열 금액의 의미를 명시하고 선택한 금액 기준을 필터와 정렬 문구에 일관되게 적용한다.
- 기초금액의 판정 전, 원천 미제공, 수집 중·실패, 불완전 원천과 실제 값을 서로 다른 상태로 표시한다.
- 분류가 0개 또는 1개인 공고를 일반 공고 한 행으로 유지하고 불필요한 분류 개수·하위 공고 문구를 붙이지 않는다.
- 분류가 2개 이상이면 Backend가 반환한 실제 `bidClsfcNo`마다 독립 행을 표시하고 `[bidClsfcNo분류]`로 구분한다.
- 변경·취소 상태의 운영 의미를 mouse hover와 keyboard focus에서 같은 내용으로 확인할 수 있게 한다.
- URL을 목록 상태의 source of truth로 유지하고 desktop/mobile에서 공고명, 상태, 핵심 금액을 읽을 수 있게 한다.

MAT-128은 기존 MAT-130의 범위를 흡수한 최종 Admin 목록 slice다. MAT-129 Backend와 동결 DTO를 공유해 병렬 구현하고, 실제 계약 대조 후 두 저장소를 동시에 배포·rollback한다.

## 2. 승인된 목록 경계

### 분류 표시

- 분류 0개: 공고 자체 1행, 분류 표기 없음.
- 분류 1개: 실제 `bidClsfcNo`를 보존한 공고 1행, 제목에는 분류 표기 없음.
- 분류 2개 이상: Backend item 하나를 독립 행 하나로 표시하고 제목을 `원본 공고명 [bidClsfcNo분류]`로 구분한다.
- 별도 부모 행, 하위 행, 접기·펼치기는 만들지 않는다.
- Backend가 이미 펼친 `items`, `totalElements`, `totalPages`, `hasNext`를 그대로 사용하며 Admin에서 regrouping이나 재pagination을 하지 않는다.
- 목록 응답에 없는 분류 identity나 공식 분류 공고명을 추론하지 않고 구매품목명·업종명을 이름으로 대체하지 않는다.

### 병렬 구현용 동결 API 계약

<!-- shared-contract:MAT-128-MAT-129/admin-bid-notice-flat-row/v1:start -->

`contract_id`는 `MAT-128-MAT-129/admin-bid-notice-flat-row/v1`, 상태는 `FROZEN`이다. MAT-128과 MAT-129의 fixture와 production code는 이 계약을 공통 기준으로 구현한다. 계약을 바꾸려면 두 계획서를 같은 내용으로 수정하고 사용자 승인 gate를 다시 통과해야 한다.

#### Endpoint와 envelope

```http
GET /api/v1/admin/bid-notices?page=0&size=20
```

- 새 query parameter를 추가하지 않는다. `granularity` opt-in 없이 기존 endpoint가 바로 펼쳐진 행을 반환한다.
- 기존 filter, repeatable filter, `amountType`, `sort`, `page`, `size`의 이름과 validation을 유지한다.
- 성공 응답은 HTTP 200과 `CommonResponse<AdminBidNoticeListResponse>`를 유지한다. Admin HTTP client는 `data`를 unwrap한다.
- `data.items[]`의 기존 `notice`와 `management` 계약은 유지하고, 각 item에 필수 non-null `row`를 추가한다.
- `row`의 nullable field도 JSON key를 생략하지 않고 `null`로 직렬화한다.

```ts
type AdminBidNoticeListRowKind = 'NOTICE' | 'CLASSIFICATION';

type BidNoticeValueAvailability =
	| 'PROVIDED'
	| 'NOT_EVALUATED'
	| 'SOURCE_NOT_PROVIDED'
	| 'NOT_APPLICABLE'
	| 'INCOMPLETE_INPUT'
	| 'INVALID_SOURCE';

interface AdminBidNoticeListResponse {
	items: Array<{
		notice: BidNoticeSummaryResponse;
		row: AdminBidNoticeListRowResponse;
		management: AdminBidNoticeManagementSummaryResponse;
	}>;
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

interface AdminBidNoticeListRowResponse {
	kind: AdminBidNoticeListRowKind;
	bidClsfcNo: string | null;
	knownClassificationCount: number;
	observedAt: string | null;
	baseAmount: number | null;
	baseAmountAvailability: BidNoticeValueAvailability;
}
```

JSON number인 `baseAmount`는 Backend `Long`, Admin `number`로 매핑하는 0 이상의 정수다. `observedAt`은 ISO-8601 offset datetime 문자열 또는 null이며 행 이름이나 identity를 만드는 데 사용하지 않는다.

#### 필드 불변식

- 모든 item에 `notice`, `row`, `management`가 존재한다.
- `row.kind=NOTICE`와 `row.bidClsfcNo=null`은 항상 함께 나타난다.
- `row.kind=CLASSIFICATION`과 trim 후 빈 문자열이 아닌 실제 canonical `row.bidClsfcNo`는 항상 함께 나타난다.
- `row.knownClassificationCount`는 0 이상의 정수이며 같은 공고의 모든 행과 `management.knownClassificationCount`에서 동일하다.
- `row.kind=CLASSIFICATION`이면 `knownClassificationCount >= 1`이다.
- `row.baseAmountAvailability=PROVIDED`일 때만 `row.baseAmount`가 0 이상의 정수이고, 나머지 availability에서는 `row.baseAmount=null`이다.
- `notice.noticeName`은 저장된 원본 공고명이다. Backend는 suffix나 별도 분류 공고명을 합성하지 않는다.
- 표시 행 identity인 `row.kind`와 기초금액 도메인 범위인 `management.scope`는 독립된 필드다. 물품·용역 0분류 singleton의 `row.kind=NOTICE + management.scope=CLASSIFICATION`은 유효하다.
- `management.classificationCatalogAvailability`와 `management.displayState.baseAmount`는 기존 enum/nullability를 그대로 유지하며, 확정 0건과 미평가·수집 중·실패를 구분하는 근거다.

#### 0/1/2+ 행 생성과 Admin 표시

| 알려진 canonical 분류 수 | Backend `items[].row`                                                                              | Admin 제목                 | 상세 query                       |
| ------------------------ | -------------------------------------------------------------------------------------------------- | -------------------------- | -------------------------------- |
| 0                        | 공고당 `{ kind: 'NOTICE', bidClsfcNo: null, knownClassificationCount: 0 }` 1개                     | 원본 공고명                | `bidClsfcNo` 생략                |
| 1                        | 실제 번호를 가진 `{ kind: 'CLASSIFICATION', bidClsfcNo: actual, knownClassificationCount: 1 }` 1개 | 원본 공고명                | `bidClsfcNo=actual` 보존         |
| 2 이상                   | 실제 canonical 번호마다 `CLASSIFICATION` 1개, 모든 행에 같은 count                                 | `원본 공고명 [actual분류]` | 각 행의 `bidClsfcNo=actual` 보존 |

- `knownClassificationCount=0`만으로 정상 complete 0건이라고 추론하지 않는다. catalog availability와 collection state가 미평가·진행·실패인지 확정 0건인지 결정한다.
- canonical 번호를 숫자로 변환하거나 1부터 다시 매기지 않는다. 화면 suffix와 상세 query에는 Backend 문자열을 그대로 사용한다.
- Admin composite key는 `${notice.id}:${row.bidClsfcNo ?? 'NOTICE'}`이며 Svelte key, DOM identity와 interaction state가 같은 값을 사용한다.
- 동일 공고의 행들이 page 경계로 나뉠 수 있으므로 Admin은 현재 page에서 형제 행 전체가 존재한다고 가정하지 않는다.

#### Pagination, filter와 sort

- `items`, `totalElements`, `totalPages`, `hasNext`, offset/limit은 공고가 아니라 filter 적용 후 펼쳐진 행 기준이다. `size=20`은 최대 행 20개다.
- Admin은 regrouping, client-side 재filter, 재sort, 재pagination 또는 total 재계산을 하지 않는다.
- `amountType=BASE_PRICE`의 min/max/presence와 `sort=AMOUNT_DESC`는 각 `row.baseAmount`에 적용해 조건을 만족한 분류 행만 반환한다.
- `BUDGET`, `ESTIMATED_PRICE`와 공고 공통 filter는 같은 공고의 각 분류 행에 동일하게 적용한다.
- Backend는 기존 주 정렬 뒤 notice ID와 canonical `bidClsfcNo` 숫자 의미 순서를 tie-break로 사용해 page 경계를 안정화한다.

#### 양쪽 fixture와 통합 gate

- MAT-129 Backend controller test는 0개, 실제 번호 1개, 실제 번호 `1/2/10` 다중 분류의 JSON field·enum·nullability와 펼쳐진 pagination을 고정한다.
- MAT-128 Admin mapper fixture는 Backend controller fixture와 같은 `items[].row` payload를 사용하며, 0/1/2+ 제목, composite key, 상세 `bidClsfcNo`, `returnTo`를 고정한다.
- 병렬 구현 중 한쪽에서 field 이름, enum, nullability 또는 pagination 의미를 임의 변경하지 않는다.
- 두 구현의 Test/Review가 끝난 뒤 Backend 실제 JSON과 Admin fixture를 대조한다. 불일치가 있으면 한쪽에 compatibility 추론을 추가하지 않고 이 동결 계약 기준으로 수정한다.
- MAT-128과 MAT-129는 같은 release에서 동시에 배포하고 동시에 rollback한다. 구 계약과 신 계약을 장기간 혼합 운영하는 fallback은 제공하지 않는다.

<!-- shared-contract:MAT-128-MAT-129/admin-bid-notice-flat-row/v1:end -->

### 기초금액 상태 우선순위

목록은 `displayState.baseAmount`, `classificationCatalogAvailability`, `row.baseAmountAvailability`와 행별 값을 다음 순서로 해석한다.

1. 정상 수집 이력이 없고 collection state가 요청 전·대기·진행·실패이면 실제 값 대신 `확인 전`, `수집 대기`, `수집 중`, `수집 실패` 의미를 표시한다.
2. 이전 정상 데이터가 있지만 현재 수집이 stale/failed이면 마지막 정상 금액을 유지하고 `이전 데이터`와 현재 실패 상태를 함께 표시한다.
3. 현재 수집이 정상일 때 availability가 `NOT_EVALUATED`, `SOURCE_NOT_PROVIDED`, `NOT_APPLICABLE`, `INCOMPLETE_INPUT`, `INVALID_SOURCE`이면 각각 판정 전, 원천 미제공, 해당 없음, 입력 불완전, 원천 데이터 오류로 구분한다.
4. row availability가 제공됨을 보장할 때만 해당 행의 금액을 원 단위로 표시한다. 일부 실패에서도 Backend가 반환한 확인 행과 이전 정상값은 숨기지 않는다.
5. 모순된 계약(`PROVIDED`인데 필요한 값이 없음, count 범위 위반)은 조용히 `-`로 축약하지 않고 mapper/policy 경계에서 드러내며 UI에는 `확인 필요`로 표시한다.

공사 NOTICE scope의 기존 `basePrice + baseAmountPublicationStatus` 경로와 물품·용역 CLASSIFICATION scope의 aggregate 경로는 같은 라벨 정책을 공유하되 서로의 값을 대신 사용하지 않는다.

## 3. 금액 필터와 표시 계약

### 현재 API가 실제로 지원하는 기준

| query value       | Backend 기준                                                    | Admin 표시안      |
| ----------------- | --------------------------------------------------------------- | ----------------- |
| `BASE_PRICE`      | 기초금액                                                        | 기초금액          |
| `ESTIMATED_PRICE` | 추정가격                                                        | 추정가격          |
| `BUDGET`          | 공사의 예산금액 또는 물품·용역의 배정예산을 담는 `budgetAmount` | 예산금액/배정예산 |

- 최소·최대·값 유무와 `AMOUNT_DESC`는 선택한 `amountType`을 그대로 Backend에 전달하고 Admin이 현재 페이지만 다시 필터링·정렬하지 않는다.
- 금액 기준 도움말, 적용 조건 chip, 정렬 label에서 승인된 `예산금액/배정예산` 용어를 일관되게 사용한다.
- 최소값이 최대값보다 크면 기존처럼 필드 오류를 표시하고 유효하지 않은 범위를 API에 전달하지 않는다.
- 필터 적용 시 `page`는 0으로 초기화하지만, 선택한 filter, sort, size는 GET query에 보존한다.

### 승인된 `BUDGET` 용어

기존 Linear done_when에는 `사업금액` 필터가 적혀 있었지만 현재 Backend의 `BUDGET`은 `budgetAmount`이며, 목록 응답은 계산된 `projectAmount` 값 없이 availability만 제공한다. Admin은 `BUDGET`을 `사업금액`으로 바꾸거나 `estimatedPrice`로 계산하지 않는다.

- 확정: MAT-128에서는 실제 API 계약을 `예산금액/배정예산`으로 명확히 표시한다.
- 실제 `projectAmount` 범위 필터가 제품 요구라면 MAT-128에서 흉내 내지 않고 별도 Backend slice와 API 계약을 먼저 추가한다.

실제 `사업금액` 범위 필터가 필요해지면 별도 Backend slice로 설계한다.

## 4. 변경·취소 상태 도움말

- `MODIFIED`와 `CANCELLED` badge는 상태 라벨 자체를 유지하고, 별도 설명 policy가 운영 의미만 제공한다.
- 변경공고는 변경된 일정·조건을 상세에서 재확인해야 한다는 의미를 설명하고 실제 변경 사유를 추론하지 않는다.
- 취소공고는 발주기관이 공고를 취소했으며 입찰 진행 대상이 아닐 수 있다는 의미를 설명한다.
- tooltip trigger는 focus 가능한 요소이며 `aria-describedby`로 설명과 연결한다. tooltip은 hover와 focus-visible에서 열리고 Escape 또는 focus 이탈 시 읽기 흐름을 방해하지 않는다.
- 색상만으로 변경·취소를 구분하지 않고 badge text와 설명을 함께 제공한다.

## 5. URL·상세 복귀 계약

- `parseBidNoticeQuery`가 filter, repeatable filter, sort, size, page를 URL에서 복원한다.
- 조건 적용은 현재 form 값을 query로 직렬화하고 `page`를 생략해 첫 페이지로 돌아간다.
- pagination은 현재 URL을 복제해 `page`만 바꾸므로 filter, sort, size와 반복 query를 보존한다.
- 상세 링크의 `returnTo`에는 현재 `/bid-notices` path와 전체 search를 담고, 상세의 목록 복귀는 안전성 검사를 거친 같은 URL로 돌아간다.
- 새로고침과 브라우저 back/forward에서도 URL만으로 같은 목록 상태를 재현한다.

## 6. Desktop·mobile 표현

- desktop은 현재 고밀도 table을 유지하되 공고명·상태·금액을 우선 열로 두고 상태 tooltip이 다른 셀을 가리지 않도록 배치한다.
- mobile에서는 1560px 표를 그대로 축소하지 않는다. 행을 읽기 가능한 compact block/card 형태로 재배치하거나 같은 수준의 responsive table pattern을 적용해 공고명, 변경·취소 상태, 기초금액 상태와 주요 일정이 첫 화면 흐름에 남게 한다.
- 업종·지역·보강·운영 점검은 핵심 정보 뒤에 배치하되 제거하지 않으며, horizontal overflow가 남는 경우에도 focus target과 tooltip이 잘리거나 화면 밖에 고정되지 않게 한다.
- 상태, 값, tooltip은 색상에만 의존하지 않고 좁은 화면에서도 text label을 유지한다.

## 7. 구현 책임과 후보 파일

### Domain·API

- `src/lib/features/bid-notices/domain/admin-bid-notice.ts`
  - Backend row kind, composite key, 실제 분류번호, 행별 금액과 availability를 Admin domain에 명시한다.
- `src/lib/features/bid-notices/domain/bid-notice-labels.ts`
  - 금액 기준, availability, 변경·취소 설명과 aggregate 표시 policy를 feature domain 함수로 둔다.
- `src/lib/features/bid-notices/domain/bid-notice-query.ts`
  - URL parse/build, chip, 선택 금액 기준 정렬 label의 일관성을 유지한다.
- `src/lib/features/bid-notices/api/admin-bid-notice-mapper.ts`
  - Backend DTO를 UI가 직접 해석하지 않도록 row identity와 scope/count/value/availability를 명시적으로 normalize하고 계약 모순을 경계에서 처리한다.

### UI·route

- `src/lib/features/bid-notices/ui/BidNoticeFilters.svelte`
  - 금액 기준 설명과 responsive filter layout을 담당한다.
- `src/lib/features/bid-notices/ui/BidNoticeTable.svelte`
  - composite row key, `[bidClsfcNo분류]` 제목, 행별 기초금액·상태, 상세 query, tooltip과 responsive 목록 표현을 담당한다.
- `src/routes/bid-notices/+page.ts`, `src/routes/bid-notices/+page.svelte`
  - URL 기반 load, current search 전달, 목록/오류/빈 상태 composition만 담당한다.

Route와 component에서 Backend enum을 임의로 번역하지 않고 domain label/policy를 사용한다. 새로 만들거나 의미를 바꾸는 non-trivial production 함수에는 역할 중심의 한국어 JSDoc 또는 이유 주석을 검토한다.

## 8. MAT-126 작업공간(200b)과의 조정

`/Users/sanghoon/.codex/worktrees/200b/mate-admin`은 `origin/main@ba39435` 기반의 미커밋 MAT-126 상세 작업이며 절대 수정하지 않는다. 그 diff에 섞인 목록 변경은 다음처럼 분리한다.

### MAT-128에서 다시 구현할 후보

- `AdminBidNoticeListManagementSummary`의 scope/count/aggregate/availability 타입
- mapper fixture의 목록 aggregate 계약
- `bidNoticeStatusDescription`과 hover/focus tooltip 아이디어
- 금액 기준 field hint
- 목록의 상태·금액 표시 아이디어. 부모 aggregate 범위가 아니라 MAT-129의 행별 값으로 다시 구현한다.

### 그대로 가져오지 않을 변경

- `하위 분류 공고 N개`와 부모-자식 안내: 승인된 독립 행 설계와 충돌한다.
- `isPurchaseItemCollectionTarget`의 SERVICE 확장과 구매품목·상세 route 변경: MAT-126 책임이다.
- 기존 `classificationAmountLabel`: collection freshness보다 catalog availability를 먼저 판단하므로 승인된 상태 우선순위에 맞게 새로 설계한다.
- 200b E2E의 상세·분류 선택 시나리오: MAT-126에 남기고 MAT-128은 목록 관련 evidence만 자기 fixture에서 작성한다.

### merge 순서별 안전한 정합 절차

두 slice 중 어느 쪽도 선행 merge를 전제로 하지 않는다.

- MAT-126이 먼저 merge되면: MAT-128 worktree를 최신 main에 rebase하고, MAT-126이 가져온 상세 및 공통 변경은 그대로 수용한다. 충돌한 목록 hunk는 이 계획의 ownership과 승인 계약을 기준으로 다시 판단하며 MAT-128 소유 변경만 남긴다.
- MAT-128이 먼저 merge되면: MAT-126 worktree를 최신 main에 rebase하고, 200b에 남아 있는 중복 목록 hunk는 MAT-128 결과를 기준으로 제거한다. MAT-126 소유의 상세·분류 선택 변경만 유지한다.
- 두 경우 모두 dirty 200b 파일이나 diff 전체를 다른 worktree로 복사하지 않고, feature ownership 단위로 충돌을 해결한다. MAT-126 상세 변경과 MAT-128 목록 변경을 한 commit/PR로 합치지 않는다.
- MAT-126 선행 여부와 무관하게 실제 분류별 목록 행은 이 MAT-128이 소유한다.

## 9. done_when

- 금액 기준에서 기초금액, 추정가격, 실제 `BUDGET` 의미를 명확히 구분하고 선택 기준의 범위·값 유무·내림차순을 Backend query로 전달한다.
- 기초금액 판정 전, 원천 미제공, 수집 대기·진행·실패, stale 이전 값, 불완전·오류 원천을 같은 `-` 또는 같은 상태로 표시하지 않는다.
- 분류 0개 또는 1개인 공고에 분류 개수, `[N분류]`, 하위 공고 안내를 표시하지 않는다.
- 분류 2개 이상은 Backend의 실제 item마다 독립 행을 표시하고 원본 공고명에 `[실제 bidClsfcNo분류]`를 붙인다.
- 분류가 1개여도 실제 `bidClsfcNo`를 상세 URL에 보존하고 0개일 때만 생략한다.
- Backend의 펼쳐진 total과 pagination을 그대로 사용하고 Admin에서 행을 다시 묶거나 자르지 않는다.
- 각 행의 composite key와 DOM identity가 같은 공고의 다른 분류와 충돌하지 않는다.
- 변경·취소 badge 설명을 mouse hover와 keyboard focus에서 동일하게 읽을 수 있다.
- filter, repeatable filter, sort, size, page가 URL에 보존되고 pagination·새로고침·상세 복귀에서 복원된다.
- desktop/mobile에서 공고명, 상태, 핵심 금액과 해당 상태 의미를 읽을 수 있다.
- 목록 API 전체 실패만 page-level 오류가 되며 개별 분류를 위한 N+1 요청이 없다.

## 10. non_goals

- 목록 응답에 없는 실제 `bidClsfcNo` 또는 공식 분류 공고명 추론
- Admin이 현재 페이지에서 Backend filter/sort를 흉내 내는 동작
- Backend, Pipelines, Frontend 변경
- 상세의 분류 선택, 기초금액·구매품목·개찰결과 연동
- 200b 작업공간 수정, commit, push, PR 생성, Linear 상태 변경

## 11. allowed_files

- `src/lib/features/bid-notices/domain/**`
- `src/lib/features/bid-notices/api/**`
- `src/lib/features/bid-notices/ui/BidNoticeFilters.svelte`
- `src/lib/features/bid-notices/ui/BidNoticeTable.svelte`
- `src/routes/bid-notices/+page.*`
- 관련 fixture와 E2E support
- `implementation_plan.md`

## 12. risk_checks

- 0개 분류를 단일 분류로 추론하거나 1개 분류에 불필요한 label을 붙이지 않는가
- `BUDGET`, `ESTIMATED_PRICE`, `BASE_PRICE`, 계산된 사업금액을 서로 대신 사용하지 않는가
- aggregate availability와 collection freshness의 우선순위가 stale 정상 값을 숨기거나 실패 값을 최신처럼 보이게 하지 않는가
- tooltip이 pointer뿐 아니라 keyboard focus에서 접근 가능하고 좁은 viewport에서 잘리지 않는가
- form 적용 시 page만 초기화되고 pagination·상세 왕복에서는 모든 반복 query, sort, size, page가 보존되는가
- MAT-126 상세 코드와 MAT-128 목록 flat-row 책임을 함께 섞지 않는가
- mapper가 Backend identifier/availability 의미를 UI에 raw DTO로 누출하지 않는가
- 같은 notice ID의 다중 행이 duplicate Svelte key·DOM id·tooltip state를 만들지 않는가
- 단일 분류 제목에서 suffix를 숨길 때 실제 `bidClsfcNo`도 지워지지 않는가
- `row.kind`와 `management.scope`를 같은 개념으로 취급하지 않는가
- Backend의 펼쳐진 total을 Admin에서 다시 계산하거나 page size만큼 재절단하지 않는가
- MAT-129와 MAT-128 한쪽만 운영에 배포되는 혼합 버전을 막는가

## 13. 구현 순서

1. MAT-129와 공유한 row DTO를 Admin domain과 mapper fixture에 반영한다.
2. 금액 종류, 상태 우선순위, 변경·취소 설명과 URL query policy를 정리한다.
3. table을 composite row identity와 분류별 독립 행으로 전환하고 상세 `bidClsfcNo + returnTo`를 보존한다.
4. desktop/mobile과 keyboard tooltip을 보완한다.
5. MAT-129 실제 DTO와 field·enum·nullability·pagination을 대조해 연동 검증한다.
6. implementation self-audit으로 승인 계약과 최종 diff를 재검산한다.

## 14. validation_commands

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm build
git diff --check
```

Implement는 focused validation 뒤 `.agents/skills/implementation-self-audit/SKILL.md`를 실행하고, 미해결 `FAIL` 없이 Test workflow에 인계한다. 독립 Test workflow가 최종 test matrix와 desktop/mobile 및 keyboard evidence를 결정한다.

## 15. 배포·rollback

- MAT-129 Backend와 MAT-128 Admin은 기존 목록 API를 동시에 변경하므로 같은 release에서 함께 배포한다.
- 한쪽만 운영에 반영되는 staggered 상태를 허용하지 않는다.
- rollback도 두 저장소를 함께 이전 계약으로 되돌린다.
- schema와 저장 데이터 변경은 없어 Admin rollback에 데이터 복구는 없다.

## 16. 승인 gate

사용자가 MAT-130 범위를 MAT-128에 흡수하고 MAT-129와 병렬 구현·동시 배포하는 안을 승인했다. `BUDGET`은 실제 계약인 `예산금액/배정예산`으로 표시하고, 계산된 사업금액 filter가 필요하면 별도 Backend child로 분리한다.

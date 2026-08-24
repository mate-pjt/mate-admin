# MAT-131 공고 상세 관련 최근공고 카드

status: approved
readiness: ready
active_track: MAT-131-related-notices
linear_issue: MAT-131
repository: mate-admin
parent_issue: MAT-112
baseline: origin/main@485385f

## 목적

공고 상세의 별도 추천 탭에서 Backend가 선별한 같은 업종·품목의 진행 중 최근공고를 최대 3개 카드로 보여주고, 선택한 target 분류 상세로 이동한다.

## 제외 범위

- Admin에서 유사도·점수·퍼센트·가중치 계산
- Backend 결과의 재정렬, 후보 보충과 종료 여부 재판정
- 모바일 전용 UX와 과거 유사공고 기능
- Backend, Pipelines, Frontend 변경

## API fixture 계약

```http
GET /v1/bid-notices/{bidNoticeId}/related-notices?bidClsfcNo={optional}&page=0&size=3
```

- data는 `relationType`, `items`, `page`, `size`, `hasNext`를 제공한다.
- relationType은 `INDUSTRY`, `DETAILED_ITEM`, `ITEM_CLASSIFICATION` 또는 null이다.
- item은 `bidNoticeId`, nullable `bidClsfcNo`, `knownClassificationCount`, `noticeName`, `bidType`, nullable `participationRegionDisplayName`, nullable `noticePublishedAt`, nullable `projectAmount`, `projectAmountAvailability`를 제공한다.
- 점수·퍼센트·가중치는 fixture, domain과 UI에 만들지 않는다.
- `INDUSTRY`는 `같은 업종 최근공고`, 품목 relation은 `같은 품목 최근공고`로 표시한다.
- Backend의 기존 page naming에 맞춘 `items`를 사용하며 Admin은 반환 순서를 그대로 표시한다.
- 업종 relation은 Backend가 직접 요구 업종과 대체 참여 허용 업종을 포함한 최종 유효 참가 업종 집합으로 확정하며, Admin은 이 근거를 재계산하지 않는다.
- 사업금액은 카드 표시 필드일 뿐 관련 공고 선별·정렬 기준이 아니며, Admin도 가격으로 결과를 필터링하거나 재정렬하지 않는다.

## 화면·상태 계약

- 공고 정보와 분리된 추천 탭에 전체 너비 섹션을 배치하고, 공고 정보 탭에서는 관련 API를 요청하지 않는다.
- Desktop에서 동일 너비 카드 최대 3개를 한 줄로 표시하고 기본 반응형만 유지한다.
- 카드 전체를 클릭할 수 있고 target bidNoticeId·bidClsfcNo와 현재 목록 returnTo를 새 상세 URL에 보존한다.
- 업무 유형 badge, 기존 분류별 공고명 formatter, 참가 지역, 공고일, 상세와 동일한 사업금액을 표시한다.
- nullable 참가 지역은 `미제공`으로 표시하고 사업금액은 상세와 같은 availability 문구를 사용한다. 추정가격·예산·기초금액·구매품목 합계로 대체하지 않는다.
- items가 비었으면 추천 탭 안에 명시적인 빈 상태를 표시한다.
- API 실패는 상세 본문과 기초금액을 가리지 않는 섹션 내부 오류·다시 시도로 격리한다.
- 일부 카드 필드 누락은 다른 카드나 상세 본문을 숨기지 않는다.

## 책임과 의존 방향

- API adapter는 URL과 DTO shape를 소유하고 Backend 응답을 Admin domain으로 검증·변환한다.
- Domain mapper는 relationType, Slice metadata, bid type, target identity와 canonical bidClsfcNo 계약을 검증한다. 결과 선별·재정렬은 하지 않는다.
- Route load는 추천 탭에서만 관련 공고를 독립 promise로 요청하고 성공·실패를 추천 탭 안에 격리한다.
- UI component는 검증된 domain 결과를 제목·카드·빈 상태·오류 상태로 표현하고, 링크에는 기존 상세 navigation 규칙을 재사용한다.
- 기존 공고명, 업무 유형, 날짜·금액 formatting을 재사용하고 의미가 다른 fallback 값을 만들지 않는다.

## 실패·재시도·보안·rollback

- related request가 실패해도 기존 상세와 기초금액은 표시한다.
- 다시 시도는 관련 공고 dependency만 무효화하며 다른 성공 section을 재요청하거나 가리지 않는다.
- route identity나 bidClsfcNo가 바뀌면 이전 관련 공고 결과를 새 상세에 재사용하지 않는다.
- returnTo는 기존 same-origin 목록 검증 결과만 전달하며 Backend 문자열을 URL로 신뢰하지 않는다.
- 새 credential, local storage, 외부 링크와 사용자 입력 HTML은 없다.
- API/domain/load/component 변경만 되돌리면 원래 상세로 복구되며 저장 데이터 rollback은 없다.

## Coding steps

### `mat131-step1-related-contract`

- 승인된 Backend fixture를 domain type과 API adapter에 고정한다.
- relationType, Slice shape, nullable 표시 필드, target bidClsfcNo와 knownClassificationCount를 검증한다.
- 미지원 enum, 비정상 page metadata, non-canonical target identity를 조용히 표시하지 않고 section 오류로 바꾼다.
- score·percentage·weight가 계약에 존재하지 않음을 focused unit으로 고정한다.

Focused validation:

```bash
pnpm test:unit -- src/lib/features/bid-notices/api/bid-notice-related-api.spec.ts
pnpm check
git diff --check
git diff --name-only
```

### `mat131-step2-related-recommendation-tab`

- 공고 정보에서는 관련 공고를 조회하지 않고 별도 추천 탭에서만 독립적으로 요청한다.
- 명시적 빈 결과, 격리된 오류·다시 시도, 동적 제목과 최대 3개 카드 UI를 완성한다.
- 카드가 target 분류와 기존 returnTo를 보존해 상세로 이동하는지 route/component test로 검증한다.
- 참가 지역과 상세의 사업금액을 표시하고 다른 의미의 발주 지역·추정가격으로 대체하지 않는다.
- 기존 overview, tab, 분류 navigation과 base amount retry를 회귀시키지 않는다.

Focused validation:

```bash
pnpm test:unit -- 'src/routes/bid-notices/[noticeId]/page-load.spec.ts' src/lib/features/bid-notices/ui/BidNoticeRelatedNotices.spec.ts
pnpm check
git diff --check
git diff --name-only
```

## done_when

- 추천 탭에서만 Backend 순서의 진행 중 관련 공고를 최대 3개 카드로 표시한다.
- relationType에 따라 같은 업종/같은 품목 제목이 정확히 바뀐다.
- 결과가 없거나 현재 공고가 종료돼 Backend가 빈 items를 주면 명시적 빈 상태를 표시한다.
- target 분류 상세 링크와 기존 목록 returnTo가 보존된다.
- nullable 참가 지역은 미제공으로, 사업금액은 상세와 같은 availability 문구로 표시되며 다른 의미의 값으로 대체되지 않는다.
- 관련 API 지연·실패·재시도가 기존 상세와 성공 section을 방해하지 않는다.
- 점수·퍼센트·가중치가 화면과 client contract에 없다.

## allowed_files

- `implementation_plan.md`
- `src/lib/features/bid-notices/api/bid-notice-related-*`
- `src/lib/features/bid-notices/domain/bid-notice-related-*`
- `src/lib/features/bid-notices/ui/BidNoticeRelatedNotices*`
- `src/lib/features/bid-notices/ui/BidNoticeOverview.svelte`
- `src/routes/bid-notices/[noticeId]/+page.ts`
- `src/routes/bid-notices/[noticeId]/+page.svelte`
- `src/routes/bid-notices/[noticeId]/page-load.spec.ts`
- 관련 focused unit/fixture와 기존 상세 focused E2E의 최소 변경

## risk_checks

- Admin이 Backend 결과를 점수화·재정렬하거나 종료 공고로 보충하지 않는가
- 이전 공고·분류의 비동기 결과가 새 route 문맥에 표시되지 않는가
- related 실패가 base amount 또는 상세 전체 실패로 합쳐지지 않는가
- 다시 시도가 다른 성공 section을 무효화하지 않는가
- target bidClsfcNo가 누락·변형되거나 부모 상세로 잘못 이동하지 않는가
- returnTo에 외부 URL이나 다른 Admin 경로가 들어가지 않는가
- 사업금액을 estimatedPrice·budget·base amount·구매품목 합계로 대체하지 않는가
- Admin이 대체 허용 업종이나 가격을 근거로 Backend 결과를 다시 선별·정렬하지 않는가
- 빈 items에서 공백 탭이나 빈 card shell이 남지 않는가

## Final validation

- implement 단계에서는 각 step의 focused validation만 실행한다.
- test/review workflow에서 contract·state isolation·navigation을 독립 검증한다.
- inspect workflow에서 Admin 전체 QC를 한 번 실행한다.
- MAT-127 실제 응답과 통합해 공사·물품·용역, 선택 분류, 빈 결과, 종료 공고를 E2E로 확인한다.

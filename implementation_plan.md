# MAT-132 Admin classification result contract

## 승인 계약

- MAT-126 상세 구현을 선행 의존하고 MAT-132 Backend의 `classificationContext`와 `classificationStates`를 Admin의 유일한 분류 사실로 사용한다.
- query가 없으면 전체 catalog만 복원하고 첫 분류를 임의 선택하지 않는다. 공사는 `NOTICE/null/0/[]`이며 분류 UI와 query를 사용하지 않는다.
- 공고 전체 `sectionCollectionState`는 상단 상태와 경고에만 사용하고 각 분류 행은 같은 `bidClsfcNo`의 `classificationStates`를 exact join한다.
- 결과가 있는 분류는 Backend가 정렬한 첫 회차를 대표로, 나머지를 과거 회차로 사용한다. 선택한 실제 `bidResultId`로 참가업체를 조회하고 응답 resource·분류·회차 echo를 검증한다.
- 누락·중복 state, catalog 밖 result, 잘못된 정렬과 participant echo는 일부 정상 화면으로 조용히 대체하지 않고 section 계약 오류로 처리한다.

## done_when

- 상세 mapper가 canonical ASCII 양의 십진 classification identity와 scope/selected/count/catalog 불변식을 검증하고 원문을 보존한다.
- 결과 contract가 전체/선택 query의 state cardinality, result classification, completeness/result 존재, numeric ordering을 검증한다.
- 전체 결과 화면은 분류별 exact state를 표시하고 성공·미공개·실패가 형제 행에 전파되지 않는다.
- 선택 분류 화면은 첫 result를 대표 최신 회차로 표시하고 과거 회차 선택 시 그 `bidResultId`의 참가업체 endpoint와 echo를 사용한다.
- 0/1/다중 분류, query 없는 direct entry, mixed state, 1/2/10 정렬, 과거 회차 participant가 unit/fixture/E2E evidence로 고정된다.

## non_goals

- MAT-132 Backend 또는 다른 repository 변경
- 임시 compatibility fallback, 분류 identity trim·숫자 변환·재번호화
- 공고 전체 상태에서 분류 상태를 추론하거나 첫 분류 자동 선택
- dependency, lockfile, harness 변경
- commit, push, PR, Linear 상태 변경

## allowed_files

- `implementation_plan.md`
- `src/lib/features/bid-notices/api/bid-notice-mapper*`
- `src/lib/features/bid-notices/api/bid-notice-result-api*`
- `src/lib/features/bid-notices/domain/bid-notice-classification*`
- `src/lib/features/bid-notices/domain/bid-notice-result.ts`
- `src/lib/features/bid-notices/ui/BidNoticeBidResults.svelte`
- `src/lib/features/bid-notices/ui/BidNoticeClassificationNavigation.svelte`
- `src/routes/bid-notices/[noticeId]/**`
- `tests/e2e/admin-operations.e2e.ts`

## risk_checks

- `selectedBidClsfcNo=null`을 첫 catalog identity로 대체하지 않는가
- `0001`, 공백, 비 ASCII 숫자, 문자, 51자 identity를 canonical로 수용하지 않는가
- 공고 전체 실패가 성공한 형제 분류 행의 상태를 덮지 않는가
- 누락·중복·unknown classification state/result를 빈 상태로 숨기지 않는가
- 대표 회차를 Admin이 다시 추론하거나 Backend 정렬 위반을 조용히 고치지 않는가
- 과거 회차 participant 요청이 선택한 실제 result ID와 echo를 유지하는가
- 공사 상세에 분류 state/query/UI가 생기지 않는가

## validation_commands

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm build
git diff --check
```

관련 상세 focused unit과 기존 Admin 상세 focused E2E를 먼저 실행하고, 구현 완료 전에 implementation self-audit을 수행한다.

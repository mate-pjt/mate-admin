# MAT-106 관리자 공고 메타데이터·결측 상태 의미별 표시 보강

status: approved
readiness: ready
active_track: MAT-106-admin-bid-notice-metadata
linear_issue: MAT-106
repository: mate-admin
parent_issue: MAT-60
workflow: implement
phase: approved
baseline: origin/main@0db49b4
dependency: MAT-96

## 1. 목적

MAT-96 Backend가 정규화한 공고 핵심 메타데이터를 관리자 공고 상세에서 의미별로 표시한다.

같은 공고 화면 안에서 기존 목록·구매품목·개찰결과·수집 운영 정보가 null을 단순 대시(`—`)로 표시하던 부분도, Backend가 제공하는 섹션 수집 상태와 값 availability만 사용해 `수집 전`, `처리 중`, `수집 실패`, `원천 미제공`, `해당 없음`, `입력 불완전`을 구분한다. Admin은 nullable 값, 개찰시각, 빈 배열 같은 간접 사실로 원인을 추측하지 않는다.

관리자는 다음 상태를 모호한 대시 문자 없이 구분할 수 있어야 한다.

- 원천이 명시한 true와 false
- 공식 업무 API에는 있지만 원천이 값을 주지 않은 상태
- 해당 업무 유형에는 적용되지 않는 상태
- 지역의무공동도급이 적용되는 상태
- 지역의무공동도급을 공고서에서 확인해야 하는 상태

Admin은 Backend가 확정한 사실과 availability를 표시한다. 나라장터 원천 문자열이나 업무별 적용 규칙을 별도로 해석하지 않는다.

## 2. 의존성과 실행 순서

- Backend 계약: MAT-96
- Endpoint: GET /api/v1/bid-notices/{id}
- MAT-96과 같은 기능 설계를 사용하지만 저장소와 PR은 분리한다.
- MAT-96 API 계약이 승인되었으므로 Backend와 병렬로 구현할 수 있다. 최종 검증과 merge는 Backend 계약 반영을 기준으로 한다.

Backend 개발과 병렬로 DTO·UI를 구현하되, MAT-96 계약을 복제한 임시 API나 fallback mapper를 만들지 않는다.

## 3. 범위

### 포함

- 공고 상세 API DTO와 Admin domain model 갱신
- 금액·입찰 절차·참여 자격·공동수급 표시
- availability와 지역의무공동도급 상태의 한국어 label·tone
- 기존 공고 상세 overview의 책임 분리
- 공사·용역·물품별 해당 없음 표시
- 공고 목록의 업종 수집 상태와 미제공 일정·금액 표시 보강
- 구매품목·개찰결과·수집 운영 영역의 모호한 대시를 기존 응답 계약에 근거한 상태 문구로 교체
- 기초금액·순공사비·구매품목 합계·단가·개찰결과의 Backend 상태 계약 반영
- 공고 목록의 대표 값과 보강 상태를 상세과 같은 Backend policy 기준으로 표시·필터
- 기존 첨부파일·구매품목·개찰결과 탭의 API 호출·지연 로딩 경계 유지

### 제외

- Backend 수집·DB·API 구현
- 사용자용 mate-frontend 수정
- 계약구분 보강 수집: MAT-98
- 업종 포함관계 보강: MAT-95
- 원문 JSON 표시
- 관리자 인증·권한 변경
- 첨부파일 API 및 수집 계약 변경
- 구매품목·개찰결과의 수집 실행, 재확인 주기, 상태 전이 변경
- 기존 탭의 호출 시점, 캐시, 재수집 명령 동작 변경

## 4. Backend 응답 계약

기본 공고 상세 API 한 번으로 작고 즉시 필요한 핵심 사실을 가져온다.

GET /api/v1/bid-notices/{id}

화면 카드마다 API를 새로 만들지 않는다. 독립 수집 생명주기를 가진 다음 API는 기존대로 지연 호출한다.

- GET /api/v1/bid-notices/{id}/attachments
- GET /api/v1/bid-notices/{id}/purchase-items
- GET /api/v1/bid-notices/{id}/bid-results

구매품목과 개찰·낙찰 API는 MAT-96에서 endpoint와 지연 조회 경계를 유지한 채 다음 응답 상태를 추가한다.

- 구매품목: 합계·단가 범위·개별 단가 availability
- 개찰·낙찰: 업무 resultStatus와 분리된 section collection state, reason, freshness

Admin은 Backend 상태를 손실 없이 domain model로 옮기고 화면 문구만 결정한다.

관리자 목록 `GET /api/v1/admin/bid-notices`도 MAT-96의 범위다. 목록은 상세 응답을 복제하지 않고 배지·필터에 필요한 축약 상태만 받는다. 목록과 상세의 한국어 label·tone은 같은 domain label policy를 사용한다.

### 4.1 header

- 기존 공고명·업무유형·상태·정정 정보
- referenceNumber

### 4.2 amount

- budgetAmount
- estimatedPrice
- vatAmount
- projectAmount
- priceDecisionMethod
- 기존 basePrice, A값 상태, lowerBoundRate, pureConstructionCost

projectAmount는 Backend가 추정가격과 VAT로 계산한 값만 표시한다. Admin이 금액을 다시 더하거나 예산금액으로 대체하지 않는다.

### 4.3 procedure

- bidMethod
- contractMethod
- successfulBidMethod
- successfulBidMethodStandard
- internationalBid
- rebidAllowed
- bidSecurityCreditorName

internationalBid와 rebidAllowed는 value와 availability를 가진다.

### 4.4 eligibility

- 기존 지역·업종·PQ 등 자격 정보
- performanceCompetition
- manufacturingRestriction
- mutualMarketEntry

신규 세 항목은 value와 availability를 가진다.

### 4.5 jointSupply

- methodCode
- methodName
- agreementReceiptMethod
- agreementReceiptType
- agreementDeadlineAt
- agreementDeadlineAvailability
- regionalMandatoryStatus

## 5. 표시 상태

일반 metadata availability:

- PROVIDED
- NOT_PROVIDED
- NOT_APPLICABLE

독립 섹션과 파생값 availability:

- PROVIDED: 값 표시
- NOT_EVALUATED: 수집 전 또는 처리 중이라 아직 판정할 수 없음
- SOURCE_NOT_PROVIDED: 원천 미제공
- NOT_APPLICABLE: 해당 없음
- INCOMPLETE_INPUT: 필요한 입력 일부가 없어 계산할 수 없음
- INVALID_SOURCE: 원천 데이터 오류

수집 실패는 개별 값 availability로 축소하지 않고 section collection state로 표시한다. 이전 성공 데이터가 함께 오면 `이전 데이터 표시 중`과 마지막 성공 시각을 함께 표시한다.

Boolean fact의 표시 원칙:

- PROVIDED + true: 항목별 긍정 문구
- PROVIDED + false: 항목별 부정 문구
- NOT_PROVIDED: 원천 미제공
- NOT_APPLICABLE: 해당 없음

true와 false를 단순 예/아니오로 반복하지 않고 실제 의미가 드러나는 문구를 사용한다.

예:

- 국제입찰 / 국내입찰
- 재입찰 허용 / 재입찰 불허
- 실적경쟁 적용 / 실적경쟁 아님
- 제조 자격 요구 / 제조 자격 미요구
- 상호시장 진출 허용 / 상호시장 진출 불허

지역의무공동도급:

- APPLICABLE: 지역의무공동도급 적용
- REFER_TO_NOTICE: 공고서 확인 필요
- NOT_PROVIDED: 원천 미제공
- NOT_APPLICABLE: 해당 없음

공동수급협정서 접수유형:

- ELECTRONIC: 전자 제출
- MANUAL: 수기 제출
- NOT_REQUIRED: 제출 대상 아님
- REFER_TO_NOTICE: 공고서 확인 필요
- OTHER: Backend가 함께 제공한 원문 접수방식 표시
- NOT_PROVIDED: 원천 미제공

agreementDeadlineAvailability가 NOT_APPLICABLE이면 제출 대상 아님, NOT_PROVIDED이면 마감일시 원천 미제공으로 표시한다. Admin이 agreementReceiptMethod 문자열을 비교해 의미를 추론하지 않는다.

일반 텍스트·금액 값이 null이면 임의의 0, 없음 또는 false로 바꾸지 않고 원천 미제공으로 표시한다. Backend가 별도 상태를 제공하는 기초금액·A값·낙찰하한율은 기존 전용 상태 계약을 유지한다.

## 6. Admin domain과 API mapper

BidNoticeDetail domain model을 Backend 의미 구조와 맞춘다.

- header
- amount
- procedure
- agencies
- eligibility
- jointSupply
- schedule

다음 공통 타입을 추가한다.

- MetadataAvailability
- OptionalBooleanFact
- RegionalMandatoryJointContractStatus
- JointSupplyAgreementReceiptType

API DTO는 Backend JSON 구조를 그대로 표현한다. mapper는 다음 작업만 수행한다.

- numeric ID를 Admin string ID로 변환
- 기관 중첩 구조를 현재 Admin domain 형태로 변환
- 산업 목록 등 기존 UI 전용 최소 projection
- Backend enum과 value를 손실 없이 전달

mapper에서 업무유형으로 availability를 재계산하거나 원천 문자열을 해석하지 않는다.

기존 잘못된 필드는 제거한다.

- isJointVentureMandatory
- jointVentureMethod
- isPerformanceRecordRequired
- isCrossMarketAllowed

기존 eligibility의 bidMethod, contractMethod, successfulBidMethod는 procedure로 이동한다.

## 7. UI 책임 분리

현재 BidNoticeOverview.svelte에 금액·기관·일정·자격 표시가 집중되어 있다. 신규 조건 분기를 같은 파일에 계속 추가하지 않는다.

BidNoticeOverview는 섹션 배치와 공통 notice 전달만 담당한다.

신규 표시 컴포넌트:

- BidNoticeAmountSection.svelte
- BidNoticeProcedureSection.svelte
- BidNoticeEligibilitySection.svelte
- BidNoticeJointSupplySection.svelte

기존 기관·일정은 현재 크기가 작으므로 overview에 유지할 수 있다. 신규 컴포넌트를 카드 안에 다시 카드로 중첩하지 않고, overview grid의 동등한 section으로 렌더링한다.

label과 tone 해석은 domain label module의 순수 함수에 둔다.

- metadata availability label
- optional Boolean fact label
- regional mandatory joint contract label

Svelte 컴포넌트 안에는 enum switch와 나라장터 필드명 해석을 반복하지 않는다.

## 8. 업무 유형별 화면

Admin은 운영 확인 화면이므로 NOT_APPLICABLE 항목을 대시로 숨기지 않고 해당 없음으로 표시한다.

Backend availability를 최종 권위로 사용한다.

- 실적경쟁: 공사·용역에서 제공 가능, 물품은 해당 없음
- 제조 자격: 용역·물품에서 제공 가능, 공사는 해당 없음
- 상호시장 진출: 공사에서 제공 가능, 용역·물품은 해당 없음
- 지역의무공동도급: 공사에서 제공 가능, 용역·물품은 해당 없음

화면은 bidType으로 이 규칙을 다시 계산하지 않는다. 위 표는 Backend 응답 검산과 표시 문구를 이해하기 위한 계약이다.

## 9. 사용자 흐름

공고 상세 진입
-> 기본 상세 API 호출
-> header, 금액, 절차, 기관, 일정, 자격, 공동수급 표시

첨부파일 탭 선택
-> 기존 첨부파일 API 호출

물품 공고의 구매품목 탭 선택
-> 기존 구매품목 API 호출

개찰·낙찰 탭 선택
-> 기존 개찰·낙찰 API 호출

MAT-106은 탭 호출 시점과 캐시 정책을 변경하지 않는다.

## 10. 오류와 결측 표시

- 기본 상세 API 실패: 기존 페이지 오류 경계 사용
- 개별 metadata NOT_PROVIDED: 페이지 오류로 처리하지 않고 원천 미제공 표시
- NOT_APPLICABLE: 해당 없음 표시
- false: 실제 부정 의미 표시
- REFER_TO_NOTICE: 공고서 확인 필요 표시
- 예상하지 못한 enum: TypeScript 계약 불일치로 숨기지 않고 개발·검증 단계에서 발견
- 값이 null이라는 이유만으로 수집 실패라고 표시하지 않음
- 기초금액은 기존 publication status, A값은 acquisition status를 그대로 사용
- 순공사비와 구매품목 합계·단가는 Backend availability만 사용
- 개찰·낙찰은 Backend section collection state와 업무 resultStatus를 분리해 표시
- HTTP 요청 실패는 Backend 수집 실패 문구로 바꾸지 않음
- 전체 수집 실패와 운영 이슈는 기존 관리자 data quality·operations 정보를 사용

## 11. 접근성·레이아웃

- status는 색상만으로 구분하지 않고 텍스트를 함께 표시한다.
- 긴 낙찰방법 적용기준과 공동수급 방식명은 줄바꿈한다.
- 금액은 원 단위와 천 단위 구분을 유지한다.
- mobile에서는 section grid를 한 열로 전환한다.
- label과 값이 버튼이나 badge 폭을 변경해 레이아웃을 흔들지 않게 한다.
- 기존 디자인 token과 StatusBadge를 재사용한다.

## 12. PR Slice

Slice label: mat-106-admin-bid-notice-metadata

유형: Admin 수직 Slice

API DTO, domain mapper, 표시 상태와 상세 UI는 하나의 PR로 완성한다. DTO만 먼저 merge하면 현재 Admin이 Backend 응답을 표시하지 못하고, UI만 먼저 merge하면 존재하지 않는 필드에 의존하므로 더 작게 나누지 않는다.

### Coding steps

1. Backend API DTO와 Admin domain 계약 갱신
2. mapper의 손실 없는 구조 변환
3. availability·상태 label module
4. overview의 금액·절차·자격·공동수급 컴포넌트 분리
5. 구매품목·개찰결과의 section/value 상태 계약 반영
6. 목록의 축약 상태 DTO·mapper·필터·배지 반영
7. 기존 목록·탭의 결측 상태 표시를 의미가 드러나는 문구로 정리
8. 기존 fixture의 계약 정합성 보완

### Slice A: Backend 독립 정리

- 목록과 상세가 공유하는 상태 label·tone policy 및 일반 원천값 formatter
- Admin 목록 mapper의 enum/value 무손실 전달과 한국어 표시 문자열 제거
- 공고기관과 참가 지역을 분리하고 수요기관명을 지역 fallback으로 사용하지 않음
- 기존 Backend 상태가 있는 기초금액·A값·낙찰하한율·업종·참가 지역·Boolean·공동수급 표시
- 공고 row와 구매품목 row에서 null 의미가 공식 원천 미제공 하나인 일반 값 표시
- 기존 필터 option/chip의 공용 label policy 적용과 제거된 자격 필터 3종 삭제

### Slice B: Backend 최종 계약 반영 후

- pureConstructionCost와 projectAmount availability
- 구매품목 section collection/freshness 및 summary totalQuantity/totalAmount/unitPriceRange availability
- 개찰·낙찰 section collection/freshness, actual/planned time 구분 및 completeness 상태
- 관리자 목록에 필요한 위 상태의 compact status/availability projection. Backend는 page의
  bidNoticeIds에 필요한 raw fact를 batch 조회하며 Admin은 행별 상세·상태 API를 호출하지 않는다.
- 상세과 목록은 같은 application 판정 enum을 전달받아 같은 Admin label policy로 표시·필터한다.
- Backend가 정정해 유지하는 자격 필터를 compact projection과 함께 다음 의미로 복구한다.
  - regionalMandatoryJointContractRule: 지역의무공동도급 적용
  - performanceCompetition: 실적경쟁
  - mutualMarketEntryAllowed: 상호시장 진출 허용
- 목록 compact 계약에 purchaseItem·bidResult 상태가 포함되면 목록 row와 빠른 필터·상태 필터에서
  상세과 동일한 enum/label 의미로 소비한다.

## 13. Allowed files

- src/lib/features/bid-notices/api/bid-notice-mapper.ts
- src/lib/features/bid-notices/api/bid-notice-purchase-item-api.ts
- src/lib/features/bid-notices/api/bid-notice-result-api.ts
- src/lib/features/bid-notices/api/admin-bid-notice-mapper.ts
- src/lib/features/bid-notices/api/admin-bid-notice-mapper.spec.ts
- src/lib/features/bid-notices/domain/admin-bid-notice.ts
- src/lib/features/bid-notices/domain/bid-notice.ts
- src/lib/features/bid-notices/domain/bid-notice-purchase-item.ts
- src/lib/features/bid-notices/domain/bid-notice-result.ts
- src/lib/features/bid-notices/domain/bid-notice-labels.ts
- src/lib/features/bid-notices/domain/bid-notice-labels.spec.ts
- src/lib/features/bid-notices/domain/bid-notice-query.ts
- src/lib/features/bid-notices/domain/bid-notice-query.spec.ts
- src/lib/features/bid-notices/ui/BidNoticeFilters.svelte
- src/lib/features/bid-notices/ui/BidNoticeTable.svelte
- src/lib/features/bid-notices/ui/BidNoticeOverview.svelte
- src/lib/features/bid-notices/ui/BidNoticeAmountSection.svelte
- src/lib/features/bid-notices/ui/BidNoticeProcedureSection.svelte
- src/lib/features/bid-notices/ui/BidNoticeEligibilitySection.svelte
- src/lib/features/bid-notices/ui/BidNoticeJointSupplySection.svelte
- src/lib/features/bid-notices/ui/BidNoticePurchaseItems.svelte
- src/lib/features/bid-notices/ui/BidNoticeBidResults.svelte
- src/lib/features/bid-notices/ui/BidNoticeManagementSummary.svelte
- src/lib/features/bid-notices/ui/BidNoticeSourceTraces.svelte
- 해당 production 변경의 컴파일 정합성에 필요한 기존 fixture
- implementation_plan.md

목록 필터 조건, 운영 명령, 첨부파일, 구매품목·개찰결과의 API 호출 시점·데이터 수집·상태 전이 계약은 변경하지 않는다. 위 기존 모듈에서는 Backend가 제공한 상태와 값을 사람이 이해할 수 있는 문구로 표시한다.

## 14. Risk checks

- Admin이 null을 false나 0으로 바꾸지 않는가
- internationalBid=false가 원천 미제공과 같은 문구로 표시되지 않는가
- rgnDutyJntcontrctYn=N 의미가 공동수급 불필요로 표시되지 않는가
- 물품·용역 비적용 조건이 수집 실패로 표시되지 않는가
- projectAmount를 Admin에서 다시 계산하거나 budgetAmount로 대체하지 않는가
- 기존 Overview에 조건 분기가 다시 집중되지 않는가
- 첨부파일·구매품목·개찰결과의 독립 호출 경계가 유지되는가
- 결측 상태 문구가 실제 Backend 상태보다 더 강한 의미를 추측하지 않는가
- 표시 문구 보강을 이유로 목록 필터·운영 명령·재수집 동작을 변경하지 않는가
- Backend MAT-96 최종 response와 DTO가 일치하는가
- 목록과 상세이 같은 Backend 상태를 서로 다른 문구로 표시하지 않는가
- 목록 행마다 상세 또는 상태 API를 추가 호출하지 않는가
- 브라우저 요청 오류와 Backend 수집 실패가 같은 상태로 표시되지 않는가
- 기초금액 publication status와 순공사비 availability가 서로 대체되지 않는가
- 구매품목 totalAmount null을 일부 단가 누락으로 추측하지 않는가
- 개찰결과 null·빈 배열을 개찰 전이나 결과 미공개로 추측하지 않는가

## 15. Focused implementation validation

- corepack pnpm check
- corepack pnpm test:unit
- corepack pnpm build
- corepack pnpm lint
- git diff --check

최종 브라우저 E2E와 전체 회귀 판단은 후속 workflow에서 독립적으로 수행한다.

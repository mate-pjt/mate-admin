---
status: approved
readiness: ready
active_track: MAT-226-collection-coverage
linear_issue: MAT-226
repository: mate-admin
parent_issue: MAT-224
---

# MAT-226 실제 수집 범위 현황과 구간 재수집 화면

## 실제 업무 E2E 테스트 전용 승인

2026-09-12 Root는 기존 live E2E와 이 계획의 FORCE_DETAILS 추가를 승인했다. 같은 공사 REGISTERED의 [10:00,10:01) KST, page100, FORCE+LIST_WITH_DETAILS·새 preview/key·업무 POST 1회만 실행한다. 기존 LIST/multi 분기는 유지한다. target.operations의 실제 5단계/작업집계와 SUCCEEDED, 현재 run의 목록 1분 인증 근거를 검산한다. 실패 terminal은 안전한 operations·ID만 보존하고 재접수하지 않는다. 목록/상세 원문과 공개 상태는 Backend/Pipeline 독립 대조로 확인하며 정상 0건을 공개 성공으로 추정하지 않는다. 서버측 키만 사용하고 최신 Backend와 Pipeline 최종 READY 후에만 실행한다.

실제 DETAILS 검증: 최신 Backend V122·readmodel READY와 Pipeline source calls0/20·Airflow healthy READY를 직접 받은 뒤 session37624에서 1회 실행했다. exit0/1 PASS(1.6분), request/target/attempt/run3, 업무 POST1/금지요청0. 실제 5단계 모두 COMPLETED·필수 job 집계와 합계 검산·SUCCEEDED, run3의 정확 [10:00,10:01) 목록 VERIFIED/page1/total1을 확인했다. reload5131ms(auth200777ms/detail2004572ms), 페이지 오류/alert0. 실제 DTO `NaraRangeOperationObservationResponse`와 `NaraRangeCollectionResponses.target.operations` 저장 코드도 대조했다. 브라우저 clean env에는 test session만 제공했고 내부/원천 token은 제공하지 않았다. 원문·정규화·공개와 외부 호출 총합의 독립 Backend/Pipeline 대조는 담당자가 소유하며 UI 단계 완료를 상세 값 확보/공개 성공으로 해석하지 않는다. 기존 request1 실패/복구 및 request2 다중 페이지 증거는 보존했다.

2026-09-12 후속 승인: 최초 실제 request/target/attempt/run 1은 원천 1회·28행·정규화/저장 공고 28개로 성공했다. 단일 UI E2E는 성공 표시 후 새로고침의 15초 표시 기대에서 실패했고 원인 미확정으로 보존한다. 별도 GET-only 후속에서 성공 표시·VERIFIED·1페이지/28행을 확인했으며 bounded 새로고침 3회는 896/932/869ms에 통과했다. 이 결과는 최초 E2E를 PASS로 변경하지 않는다.

Root는 기존 E2E와 이 계획 두 파일에 한정해 `MATE_LIVE_SCENARIO=FORCE_MULTIPAGE`, pageSize 10을 승인했다. 이미 VERIFIED인 같은 구간을 FORCE·명시 추가비용 확인·새 preview/새 requestKey의 POST 한 번으로 재수집하고 기존 request 1은 보존한다. 실제 total 기준 `max(1, ceil(totalCount / pageSize))` 및 최소 2페이지를 확인하며 28건을 고정 응답으로 가정하지 않는다. 실제 원천 응답이 10건 이하면 다중 페이지 검증 미충족으로 보고한다. 기존 pageSize 100/MISSING_ONLY 시나리오는 유지한다. Source 담당의 pageSize 10 READY와 외부 호출 20회 상한, Backend READY를 확인한 뒤 실행한다. 실패 시 새 접수로 반복하지 않는다. 새로고침 기대 15초는 유지하고 API 경로·상태·소요 시간·화면 오류 개수만 기록해 원문과 자격증명을 남기지 않는다. DB/원천 페이지별 건수·총합·저장/worker·coverage의 일치는 다른 담당자의 독립 증거로 대조한다.

후속 실제 UI 검증 session 89533은 exit 0, 1 PASS(49.1초)다. 새 request/target/attempt/run 2가 SUCCEEDED·활성 0이며 공사 등록일 그룹 VERIFIED, 3페이지·원문 28행을 실제 화면에서 확인했다. 업무 POST는 정확히 1회, 금지 요청은 0회다. 새로고침 성공 표시까지 1278ms(auth 200: 829ms, 상세 200: 1171ms), 화면 오류/alert는 0개다. 최초 실패의 `test-results/live`는 보존하고 이번 실행은 별도 `test-results/live-multipage`를 사용했다. 원문 페이지·저장·기존 요청 보존에 대한 독립 DB/Pipeline 대조는 해당 담당자가 소유한다.

변경 자체 점검: 승인 계약·범위·API/state 의미·중복접수 방지·보안·검증 무결성 PASS(테스트와 계획 두 파일만 후속 변경, 실제 응답 사용, 기존 15초 기대 유지, Node 24 scoped ESLint/strict TS/Prettier/diff 공백 검사 통과). production 함수·책임 경계·UX/accessibility·함수 문서 변경은 N/A(제품 파일 변경 없음). 최초 timeout의 원인은 재현되지 않아 미확정이며, 운영 로그인은 제외했고 격리 세션을 사용했다는 한계를 유지한다. 구현 자체 점검은 독립 리뷰나 전체 PR 완료를 대신하지 않는다.

2026-09-11 사용자 승인 갱신: 관리자 화면을 포함해 실제 Backend/Airflow 업무 흐름까지 검증하되 운영 로그인은 제외한다. Root가 테스트 전용 `playwright.live.config.ts`, `tests/support/live-admin-relay.mjs`, `tests/e2e-live/range-collections.live.e2e.ts` 및 이 계획절 4파일 편집을 승인했다. 이 저장소에는 test workflow launcher·test skill이 없으므로 기존 계획 승인 계약에 기록하며 하네스를 추가하지 않는다. 기존의 API fixture 브라우저 검증과 이번 실제 업무 E2E를 구분한다.

합성 관리자 세션만 별도 loopback relay가 제공하고 allowlist 업무 API는 실제 Backend 응답을 변경하지 않고 전달한다. 서버측 격리 Backend 인증값은 relay 프로세스 환경에만 주입하며 브라우저·PUBLIC 환경·로그·저장소로 보내지 않는다. literal loopback origin, test-only HttpOnly cookie, same-origin/CSRF, method/path allowlist, POST 32KiB·응답 8MiB·upstream 30초 상한과 redirect 거절, 요청/응답 header allowlist를 적용한다. 운영 auth 제품 구현·인증 우회·기존 사용자 서버 재사용/변경은 제외한다.

초기 두 페이지 합성 원천 계획은 실제 접수 전에 보류했다. 2026-09-12 사용자 승인 갱신에 따라 2026-09-01 KST 10:00~10:30, 공사 등록일 조회 한 그룹을 실제 나라장터 응답으로 검증한다. pageSize=100, 외부 호출 총 한도 20회는 Pipeline 경계에서 제한한다. Backend 시드/실제 원천 연결/실제 Airflow 실행은 root와 해당 저장소 담당자가 소유한다. Admin은 실제 현황→preview→202 접수→동일 키 GET→요청 상세→실제 worker 종료 뒤 수동 새로고침→실제 인증 근거를 확인한다. 업무 API 응답 대체, 내부 endpoint 브라우저 호출, 강제 POST 응답 유실은 하지 않는다. 원문 정규화/DB 전이는 root의 동일 request/target/attempt/run ID 대조로 연결한다.

실행 전 root가 서로 다른 미사용 `MATE_LIVE_ADMIN_URL`, `MATE_LIVE_RELAY_URL`, `MATE_LIVE_BACKEND_URL`과 새 test session key, 격리 Backend용 token을 확정한다. Relay만 `MATE_LIVE_INTERNAL_API_TOKEN`을 받고 Playwright/Vite에는 전달하지 않는다. `MATE_LIVE_PAGE_SIZE=100`, 최대 10분 `MATE_LIVE_WAIT_MS`를 명시하며 예상 응답 건수는 환경으로 강제하지 않는다. Admin 담당은 운영 환경 파일/secret을 읽지 않는다. 실제 원천 키의 안전한 주입은 승인된 원천 담당자만 수행한다. Root의 별도 업무 실행 신호 전 브라우저 접수를 시작하지 않으며 실제 실행 전까지 PASS나 전체 E2E 완료를 주장하지 않는다.

Root의 현재 격리 runtime 배정은 Backend `http://127.0.0.1:18180`, relay `http://127.0.0.1:18183`, Admin `http://127.0.0.1:18184`다. 실행 직전 충돌을 다시 확인하며 기존 사용자 프로세스를 재사용하지 않는다. 실제 Clock을 유지하며 운영 설정 파일은 수정하지 않는다.

실제 totalCount는 안전한 0 이상 JSON 정수이고 pageCount는 양수 JSON 정수여야 한다. Backend verifier와 같은 `max(1, ceil(totalCount / 100))` 및 실제 DOM의 페이지·원문 건수를 검산한다. terminal을 먼저 제한 시간 안에 기다린 뒤 SUCCEEDED인지 판단하며 한도/운영 실패를 성공으로 완화하거나 재접수하지 않는다. 정상 0건은 VERIFIED·첫 페이지 성공으로 인정하되 공고 저장 검증은 0건 비적용으로 기록한다. 양수 응답의 실제 raw 페이지/item 합·정규화/유일 공고 저장 및 전체 외부 호출 20회 이하는 Backend/Pipeline 담당자의 독립 DB·Airflow 증거와 대조해야 최종 완료다. 화면 evidence만으로 저장 검증을 대신하지 않는다. Root는 이 변경을 E2E·계획 두 파일에 한정해 승인했다.

Root 추가 승인으로 같은 relay 파일의 `--self-test` 모드에서 실제 환경값·socket·upstream 호출 없이 loopback/allowlist/Origin/cookie/CSRF/본문·응답 크기/인증값 반사 방어를 검증한다. Node 24.19.0에서 해당 순수 검사, node 문법 검사, 승인 파일만의 Prettier·ESLint·strict TS 및 diff 공백 검사를 통과했다. 실제 HTTP relay 상한·redirect 및 브라우저/Backend/Airflow 연동 결과는 아직 미검증이며 별도 runtime 승인 후 확인한다.

## 범위와 승인

### Step 8 요청 상세의 실제 단계 관측 표시 승인

Root가 Backend의 `targets.items[].operations` 실제 상태·job 집계 표시를 승인했다. 변경 범위는 range domain/model·presentation, api DTO/parser/mapper, RequestDetailPanel, API/presentation spec, 기존 range fixture E2E와 이 계획이다. 구응답 필드 생략과 null은 미제공이며 0건으로 바꾸지 않는다. 필수 숫자는 안전한 0 이상 정수로 검산하고 미래 operation/status는 중립으로 표시한다. 작업·행 건수를 공고수·미공개수·확보율로 추정하지 않으며 날짜 상세 UNKNOWN은 유지한다. 기존 보안·FORCE·디자인을 재사용한다. 이 저장소에는 implement launcher가 없어 승인 계획 계약을 사용하며 하네스를 추가하지 않는다. 단위·정적·영향 fixture 이후에만 세 측 READY와 root 승인 아래 별도 실제 상세 E2E를 진행한다.

Backend 담당과 합의한 exact 관측은 operation/status 및 sourcePayloadCount, pendingPayloadCount, processedPayloadCount, partiallyProcessedPayloadCount, failedPayloadCount, itemCount, failedItemCount다. 상태는 PENDING/RUNNING/COMPLETED/PARTIALLY_FAILED/FAILED/SKIPPED/ABORTED이며 pending 집계는 RECEIVED/PROCESSING/RETRY_WAIT다. 원문 작업 합계와 실패 행 상한을 검산한다. 신응답은 실제 run 없으면 null, run 있으면 대상별 업무와 요청 profile의 등록 단계 전체를 제공한다. 공사 대상에 요청 내 다른 물품 대상의 PURCHASE_ITEM을 강제하지 않는다. 구응답 생략/null과 미래 enum은 중립 표시한다. 실제 Backend readmodel 저장/HTTP 연동은 담당 구현 완료 후 재대조한다.

Step 8 검증: Node24 range unit 275 PASS, Svelte 0 errors/0 warnings, scoped ESLint 통과. 영향 fixture 2 PASS(session12363,14.3초), 상세 reload GET200/421ms. 실제 업무 API와 분리된 기존 loopback18185 config/reusefalse를 사용했다. 첫 unit의 explicit undefined fixture는 실제 JSON 생략과 달라 delete로 교정했고 제품 검산은 완화하지 않았다. 첫 브라우저 실행은 sandbox listen EPERM으로 미실행, 권한 확장된 동일 config로 정상 검증했다. 이전 실패 산출물은 보존한다.

Step 8 implementation-self-audit: 승인 계약·범위 PASS(생산6/spec2/browser1/계획1, 요청 상세만 표시); 책임 PASS(feature parser→mapper→UI); API 계약 PASS(담당 exact 합의, 실제 HTTP는 잔여); 상태·값 PASS(null/unknown/0 구별, 집계와 공개 구별); 상호작용 안전 PASS(새 명령 없음); UX·접근성 PASS(기존 section/heading/badge 및 반응형 흐름, fixture2); 보안 PASS(원문·token·internal URI 없음); 함수 문서 PASS(operationObservation/actualTarget/parseRangeRequestDetail/target 및 단계 label/badge의 이유·계약 주석 확인); 유지보수 PASS(기존 feature와 표시명 재사용, 의존성 없음); 검증 무결성 PASS(필수 숫자·집계·연결·미지원/미제공 회귀, 기대 완화 없음); 잔여 위험 PASS(명시: 실제 Backend readmodel·DETAILS E2E 미검증, 독립 리뷰 대기). 자체 점검은 독립 검증이나 PR 완료를 대신하지 않는다.

### Step 7 상세 포함 요청 최소 연결 승인

사용자와 root가 전체 상세 연계 E2E 범위의 최소 Admin 연결을 승인했다. 입력 최상위 optional `collectionProfile`은 생략 시 `LIST_ONLY`, 상세 포함은 `LIST_WITH_DETAILS`이며 FORCE에서만 허용한다. 기존 FORCE 추가 확인·preview 만료·고정 본문/키·권한 경계를 재사용한다. profile 변경은 미리보기를 무효화하고, preview/접수증/요청 상세에는 반환된 profile·expectedOperations를 수집 계획으로 표시한다. operation은 기존 BID_NOTICE_LIST를 유지하며 계획 자체를 상세 공개/성공의 증거로 해석하지 않는다. Backend와 합의한 legacy 호환은 두 신필드 모두 생략한 구응답만 LIST_ONLY/[BID_NOTICE_LIST]이며 하나 누락·null·알려진 값의 모순은 거절한다. 미래 enum은 중립으로 보존하고 접수 확인을 막는다. detailAcquisition은 별도 readmodel 확정 전 UNKNOWN 표현을 그대로 유지한다.

승인 수정 경계는 기존 range-collections의 domain(range-collection/input/submission/presentation), api(dto/parser/mapper), ui(Form/PreviewPanel/ReceiptPanel), 해당 input/submission/API/presentation spec과 기존 range browser test, live E2E 및 이 계획이다. 새 auth·공용 transport·디자인·의존성 변경은 하지 않는다. 공사 상세 계획은 BID_NOTICE_LIST/ LICENSE_LIMIT/ PARTICIPATION_REGION/ BASE_AMOUNT/ BID_RESULT, 물품·용역이 포함되면 BID_RESULT 앞에 PURCHASE_ITEM이 추가된다. A값은 BASE_AMOUNT 단계에 포함된다. 입력·미지원·legacy·FORCE 확인·실제 재조회 보존을 정적/단위/fixture UI로 검증하고, 실제 업무 E2E는 Backend/Pipeline의 작은 범위·호출 상한 READY 이후에만 수행한다.

독립 리뷰의 접수 응답 profile 불일치 finding을 root가 승인하여 기존 api/range-collection-api.ts도 범위에 포함했다. 요청의 생략 기본 LIST_ONLY까지 포함해 응답 profile과 비교하며, 상세 요청에 목록 접수증이나 legacy 목록 응답이 돌아오면 계약 오류로 보내 기존 uncertain·고정 키·수동 복구를 유지한다. 자동 재접수나 성공 승격은 하지 않는다.

Step 7 현재 검증: range unit 259 PASS(8 files), Svelte check 0 errors/0 warnings, 변경 경계 ESLint/Prettier/diff 공백 PASS. P2 교정 전 fixture 전체 32 PASS, 교정 후 목록 접수·상세 포함·같은 키 복구 영향 3 PASS(session 62627, 50.8초)이며 상세 reload의 실제 GET 200은 419ms였다. 이 검증은 실제 업무 응답을 차단한 fixture다. 신규 fixture의 정확 label locator와 탐색 완료 전 reload 실패를 기록·교정했고, 후속 5초 표시 timeout은 snapshot에 정상 내용이 있었지만 원인 확정은 하지 않았다. Root 승인으로 제품 30초 읽기 상한 내 실제 응답/내용 검산을 먼저 끝낸 뒤 기존 5초 표시 기대를 적용한다. 각 이전 실패 산출물은 `/private/tmp/mat226-details-fixture.HFAP9g`의 별도 결과 디렉터리에 보존했다. 실제 E2E의 기존 15초 기대는 변경하지 않았다.

Step 7 implementation-self-audit:

| 항목          | 판정·근거                                                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 승인 계약     | PASS: 상세 포함은 FORCE만, 목록 기본값 유지, preview/접수증/상세의 계획 표시만 추가                                                                                                     |
| 범위          | PASS: 생산 11파일·spec 4파일·기존 browser 1파일·계획 1파일; 임시 fixture config는 root 별도 승인                                                                                        |
| 책임          | PASS: 입력/응답 검산은 feature domain/API, 상태는 기존 submission, 표시는 기존 UI                                                                                                       |
| API 계약      | PASS: Backend 실제 Request/Response/Profile 코드와 필드·단계 순서·legacy 조건 대조; input/receipt 불일치 회귀                                                                           |
| 상태·값 의미  | PASS: 계획과 상세 성공을 분리, future enum 중립/확인 차단, UNKNOWN/counts null 표현 유지                                                                                                |
| 상호작용 안전 | PASS: FORCE 확인·권한·미리보기 무효화·고정 키/본문·uncertain 복구 유지                                                                                                                  |
| UX·접근성     | PASS: 기존 label/combobox/확인 대화상자 사용; 전체 fixture의 모바일·44px·focus 회귀 유지                                                                                                |
| 보안·개인정보 | PASS: auth/transport 변경 없음, 내부 키/원문 전달 없음, fixture 목적지는 비업무 포트                                                                                                    |
| 함수 문서     | PASS: normalizeRangePreviewInput, collectionPlan, mapper 2개, isKnownRangePreview/controller.preview, 계획 label 2개, Form.preview/confirm, createRangeCollection의 책임/주석 직접 확인 |
| 유지보수      | PASS: 기존 feature 파일 경계와 명시 enum 재사용; 새 공용 추상화/의존성 없음                                                                                                             |
| 검증 무결성   | PASS: 기대 상태/본문 검산 유지, P2 다운그레이드와 불명확 상태 반례 추가, 실패 산출물 보존                                                                                               |
| 잔여 위험     | PASS(명시): 실제 상세 E2E 및 detailAcquisition readmodel은 아직 미완료; 계획 표시를 상세 성공 증거로 주장하지 않음                                                                      |

범위 원천은 Linear MAT-226과 MAT-224 승인 설계다. 2026-09-10 사용자가 root가 서브에이전트를 피드백하며 전체 구현/test/review를 진행하도록 위임했다. Root가 단계별 계약과 결과를 검토하고 정책/범위 변경만 재질문한다. 제품 코드는 이 worktree에서만 작성하며 Backend/Pipelines 파일을 수정하지 않는다. Inspect는 root이며 commit/push/PR/배포는 별도 승인이다.

origin/main a64235c에서 codex/MAT-226-collection-coverage / mate-admin-mat226을 생성했다. Backend MAT-225의 실제 조회 Controller/HTTP DTO를 root가 확인해 읽기 계약에 대한 Step 1 편집을 승인했다. Backend 실행 검증과 요청 API는 별도 의존이며 실제 연결 완료를 뜻하지 않는다. 인증 기반의 별도 범위 확장 질문은 응답 대기이며 인증 우회 없이 UI/계약 테스트를 진행한다.

## 기존 구조와 확인된 제약

src/routes는 URL/조립, src/lib/features의 feature별 api/domain/ui가 비즈니스 표현, 공용 transport는 src/lib/api/http-client.ts다. 정적 SPA와 same-origin cookie/CSRF, CommonResponse/ApiError 및 기존 PageHeader/PageState/Pagination/StatusBadge/ConfirmDialog를 재사용한다. 새로운 global store/Java식 ports를 만들지 않는다.

기존 manual-collections는 mock 데이터/안내 submit이므로 실제 요청 로직으로 재사용하지 않는다. collection-runs에는 실제 API client가 있지만 Backend facade는 MAT-90 미구현이다. 새 coverage day 응답 자체로 실제 runId/window/group/page counts/verifiedAt 근거를 보여주고 미지원 run 상세 링크를 강제하지 않는다. 기존 메뉴는 src/routes/+layout.svelte가 소유한다.

Backend 현재 /api/v1/admin/**는 ROLE_INTERNAL_API 토큰 경계이며 Admin의 /v1/admin/auth/session|login|logout cookie API는 확인되지 않았다. 브라우저에 내부 토큰을 넣거나 permitAll로 우회하지 않는다. 로그인/운영 E2E는 별도 인증 연동 없이는 완료라고 보고하지 않는다.

## 화면 계약

- 공유할 날짜 범위/업무 필터/선택 날짜/page는 URL에 보존한다. KST 날짜와 Backend의 UTC 범위 매핑을 표시하고 브라우저 현지 timezone으로 날짜를 바꾸지 않는다.
- 일별 현황 → 선택 날짜 30분 칸 → 차원별 실제 조회 근거/최근 시도/상세 확보 상태를 보여준다. 48칸은 표시 단위이며 48개의 실행을 꾸며내지 않는다.
- 관리 여부(밖/미래/유예/관리중), coverage(미확인/누락/부분/완료), 최근 시도 상태를 별도 데이터로 다룬다. 하나의 실패가 과거 검증 완료를 지우지 않는다. 누락 count/unknown enum을 0/정상으로 치환하지 않는다.
- 공고 목록의 등록/변경 조회 완료와 공고별 면허/지역/기초금액/A/개찰·낙찰 확보 상태는 독립 영역이다. 아직 조회되지 않은 상세를 미공개 또는 해당 없음으로 추정하지 않는다.
- MISSING_ONLY 입력→preview→실제 실행/제외/경합 확인→사유 입력→접수. FORCE는 선택 범위 추가 확인이며 입력이 바뀌면 preview/확인을 무효화한다.
- 202는 완료가 아닌 접수다. requestId 상세 URL에서 진행/완료/실패와 시도 이력을 보여준다. 통신 결과 불명확 시 같은 입력/requestKey를 유지하여 중복 접수를 방지한다.
- 재진입은 Backend 요청 목록/상세를 재조회한다. 접수 응답 유실시 requestKey로 안전하게 조회하거나 동일 입력/키로 재접수할 수 있는 Backend 계약을 먼저 확정한다. 민감 데이터는 localStorage에 저장하지 않는다.
- polling은 비중첩 단일 요청, bounded 간격/backoff, context 세대 확인, unmount 취소/늦은 응답 무시, terminal에서 종료한다. 401/403/404/409/429/5xx 및 비활성을 구분한다.

## 수정 경로

신규 src/lib/features/collection-coverage/{api,domain,ui}/**, range-collections/{api,domain,ui}/**; src/routes/collection-coverage/+page.{ts,svelte}, days/[date]/+page.{ts,svelte}, requests/+page.{ts,svelte}, requests/[requestId]/+page.{ts,svelte}.

기존 src/routes/+layout.svelte에 메뉴, src/routes/collection-runs/+page.svelte에 실제 지원되는 현황 진입 링크만 추가한다. 공용 http-client는 현재 202/CSRF/오류 계약을 지원하므로 수정하지 않는다. auth는 기존 권한 표시를 재사용하되 Backend 실제 권한 계약과 대조하고 UI 조건이 서버 권한을 대신한다고 주장하지 않는다.

mock은 독립 test fixture에만 사용한다. 실제 화면에 샘플 성공 데이터를 fallback하지 않는다. fixtures/tests는 대응 feature spec 및 실제 있는 e2e 경계에 둔다. package/lockfile/harness/무관 화면/장기 docs는 제외한다.

## 구현 단계와 의존

1. Backend 확정 DTO를 읽어 API/mappers/URL query와 상태 policy를 구현하고 strict validation/unknown/error/idempotency 입력 단위 검증. Root에게 정확한 필드와 실패 계약을 먼저 제출한다.
2. 날짜/일/30분 현황과 실제 근거/상세 확보 UI를 기존 primitive로 조립한다. 분리된 상태를 통합 green으로 오판하지 않는지 검증한다.
3. preview/접수/FORCE/요청상세/재진입/polling 연결. 기존 transport 유지, context generation과 동일 requestKey를 검증한다.
4. navigation/권한/미지원 및 소규모 계약 integration 후 self-audit. 인증 미해결이면 운영 브라우저 E2E 한계를 명확히 남긴다.

각 step 시작 전 결과/파일/불변식/위험/검증을 root에 보내고 피드백 후 편집한다. Backend DTO 변경을 추측하거나 부모 정책을 임의 확장하지 않는다.

### Step 1 상세 편집 승인 — collection-coverage 읽기 계약

Root의 사용자 위임 승인에 따라 collection-coverage/api 아래 collection-coverage-api.ts, collection-coverage-dto.ts, collection-coverage-parser.ts, collection-coverage-mapper.ts 및 domain 아래 collection-coverage.ts, collection-coverage-query.ts, collection-coverage-error.ts와 대응 인접 spec만 편집한다. UI/route/POST/공용 transport는 아직 편집하지 않는다.

계약 원본은 mate-backend-mat225의 NaraCoverageQueryController.kt 및 response/NaraCoverageQueryResponse.kt다. GET /api/v1/admin/nara/collection-coverage는 startDate/endDate 양 끝을 포함한 최대 93일과 optional businessType(CONSTRUCTION/GOODS/SERVICE)을 받는다. /days/{date}는 같은 업무 필터로 해당 서울 날짜의 48칸을 반환한다. 공용 API base가 /api이므로 feature client 경로는 /v1/admin/nara/collection-coverage로 구성한다.

응답 timeZone/asOf/selection/operationalConfigured/autoRecoveryConfigured/graceSeconds를 보존하고, 날짜별 요약과 하루 evidence/slots는 실제 DTO에 맞춰 검증한다. evidenceId는 문자열, runId는 JSON 정수다. unsafe integer는 조용히 반올림하지 않고 계약 오류다. Instant 원문은 소수초 정밀도를 보존하며 날짜 선택과 비교는 브라우저 현지 시간대에 의존하지 않는다. totalCount는 원천 응답 행 수, DurationSeconds는 선택 그룹별 시간 합계다. 상세 UNKNOWN/counts=null과 nullable 시도·최근 인증은 0이나 정상으로 변환하지 않는다.

getJson<unknown> 후 구조 검증과 domain 변환을 분리한다. 알 수 없는 상태 enum은 명시적 unknown으로 보존하며 malformed 구조와 구별한다. 누락/중복 날짜·그룹·48칸 및 깨진 evidence 참조를 정상 화면 데이터로 채우지 않는다. 서버 대표 상태를 클라이언트에서 재계산하지 않는다. 정확한 기간/업무 선택, 빈 값·0건·null·unknown·잘못된 수치·UTC/KST 경계·윤일·URL 왕복·실패 run의 부분 인증·이전 성공과 최근 실패·HTTP/네트워크 오류의 focused 검증을 수행한다.

Backend DTO의 작성은 확인했으나 아직 Step 2 실행 검증 전이다. 필드 변경이 발생하면 root와 동기화하고 성공 데이터를 임의 구성하지 않는다. 새 요청 API/권한 정책은 이 읽기 단계 승인에 포함되지 않는다.

### Step 2 상세 편집 승인 — 날짜 현황과 하루 근거 UI

Root가 Step 1을 인수하고 조회 UI를 승인했다. 신규 routes는 src/routes/collection-coverage/+page.{ts,svelte}와 days/[date]/+page.{ts,svelte}, UI는 collection-coverage/ui의 CoverageFilters.svelte, CoverageConfigurationNotice.svelte, CoverageDateTable.svelte, CoverageSlotGrid.svelte, CoverageGroupEvidence.svelte, CoverageDetailAcquisition.svelte다. 표시·초기 URL 정책은 domain/collection-coverage-presentation.ts와 인접 spec에 둔다. route의 인접 spec 및 tests/e2e/collection-coverage.e2e.ts에서 격리 응답으로 검증한다. 기존 메뉴·미지원 run 링크·재수집 POST/버튼 실행·공용 transport는 변경하지 않는다.

범위 선택 query가 전혀 없는 첫 진입만 현재 KST 월의 첫날~마지막 날과 전체 업무로 URL을 정규화한다. 일부 누락·잘못된 query는 명시 오류다. 날짜표에서 실제 날짜 상세로 이동하고, 하루의 48칸은 표시 단위이지 가상 run이 아니다. 선택 칸의 실제 관리/확인대상/근거/부족·유예·미래와 그룹별 최근 시도 및 상세 확보를 구분한다. unknown operation은 coverageStatus가 VERIFIED여도 완료색을 사용하지 않는다. 시간 합계는 선택 그룹별 합산임을 표시한다.

조회는 PageLoad가 소유한다. 설치된 SvelteKit의 navigation token 경계로 오래된 탐색 결과의 화면 반영을 막으며, 진행 중 HTTP 요청의 물리적 abort는 보장하지 않는다. 새 전역 요청 관리자나 polling은 만들지 않으며 Step 3의 polling 취소는 별도다. 키보드 칸 선택·focus·좁은 화면, loading/error/unknown 및 실제 API 경계를 focused Vitest와 격리 브라우저 응답으로 확인한다. fixture는 테스트에만 존재하며 운영 인증 E2E 완료를 주장하지 않는다. 공유 설치를 수정하지 않고 검증 캐시와 생성 산출물은 본 worktree에 한정한다.

## 검증과 인계

### Step 5 실행 연결 상태 표시 계약

range-collections의 api/range-collection-parser.ts, domain/range-collection.ts·range-collection-presentation.ts, ui/RangeRequestDetailPanel.svelte·RangeReceiptPanel.svelte와 기존 API/presentation spec 및 range e2e만 수정한다. QUEUED는 nonterminal이고 runId가 null이며 attemptId는 null 또는 실제 십진 문자열이다. attempt가 있으면 실행 준비됨·실행 대기로 표시하되 PREPARED를 새 대상 enum으로 만들지 않는다. RUNNING은 nonterminal과 실제 attemptId/runId가 모두 필요하며 실행 중이라는 정보 톤만 사용한다. 미지원 enum은 중립, 식별자 정밀도와 null의 의미는 그대로 보존한다.

요청 ACCEPTED는 접수 사실만 표시하고 대상의 실행 대기를 단정하지 않는다. 현재 대상 상태와 ID는 수동 GET 응답으로만 갱신하며 완료·실패·attempt 이력·claim HTTP·polling은 추가하지 않는다. 기존 권한·UUID 복구·same-origin transport는 변경하지 않는다. 실제 Backend 연결이나 운영 인증 E2E 완료를 의미하지 않으며 기존 격리 캐시·Node 24 환경의 focused 검증과 구현 자체 감사를 적용한다.

### Step 4 현황 진입·권한 표시·입력 전달 연결 계약

신규 collection-coverage/domain/coverage-request-selection.ts와 인접 spec, 기존 coverage/+page.svelte·days/[date]/+page.svelte·requests/+page.svelte, routes/+layout.svelte·collection-runs/+page.svelte, RangeRequestForm.svelte, coverage/range e2e 두 파일과 이 계약 절만 편집한다. Coverage helper는 자체 window/groups만 반환하며 route가 기존 range entry serializer를 호출한다. 성공한 실제 selection/slot/groups만 전달하고 busy/error/unknown operation에는 낡은 액션을 표시하지 않는다. 93일·미래는 자동 절단하지 않으며 지원 상한 등 입력 전달 실패는 명시 안내와 비활성 상태로 표시한다. 특정 그룹 선택은 그 그룹 하나만 전달한다.

메뉴와 현황 진입은 기존 COLLECTION_RUN_READ 표시를 사용하고 요청 작성 액션은 MANUAL_COLLECTION_OPERATE와 분리한다. 직접 요청 URL에서도 canOperate로 preview/confirm/create/retry의 UI와 handler를 모두 제한한다. 권한 변경은 이미 전송한 요청을 취소·실패·새 키로 바꾸지 않으며 UUID 수동 GET 복구와 접수증을 유지한다. 기존 session/hasPermission을 재사용할 뿐 Backend 실제 인가나 운영 인증 완료를 주장하지 않는다. 선택 칸 상세 badge는 기존 coverageSlotBadge로 통일하고 새 상태·polling·상세 확보 추정은 추가하지 않는다. 검증 session은 fixture에만 두며 auth/transport/package는 수정하지 않는다.

### Step 3-3 요청 목록·상세 수동 조회와 입력 전달 계약

신규 domain/range-collection-entry-query.ts·range-collection-read-state.ts와 인접 spec, ui/RangeRequestTable.svelte·RangeRequestDetailPanel.svelte, requests/[requestId]/+page.ts·+page.svelte를 추가한다. 기존 requests 두 route, RangeRequestForm·RangeReceiptPanel, range-collection-presentation.ts/spec, range e2e와 이 계약 절만 수정한다. 공용 코드·auth·의존성·Backend·coverage 진입 링크·메뉴는 변경하지 않는다.

entry URL은 page/size와 from/to/groups 전체 또는 recoveryKey 단독을 허용한다. groups는 하나의 query 값에 실제 sourceOperation/queryType 토큰 1~~6개를 쉼표로 연결하고 URLSearchParams로 인코딩한다. 허용된 6조합만 인정하고 정렬한 집합을 context identity로 쓴다. unknown/중복 query·빈 토큰·중복 그룹·부분 선택·selection/recovery 동시 사용은 거절한다. mode/FORCE/reason/preview는 전달하지 않는다. from/to는 UTC 분 반개구간과 기존 KST 2000~~9998년 범위를 검증하며 31일 초과나 미래를 자르지 않고 입력으로 보존해 수정 안내와 접수 차단을 적용한다. 서버의 최종 기간 판정을 대신하지 않는다. 초기 입력 전달은 자동 preview·UUID·POST를 만들지 않는다.

Form context는 목록 상태와 분리한다. afterNavigate에서 명시적으로 다른 정규화 entry로 탐색했을 때 unlocked인 경우만 epoch를 바꾼다. page/size 변경·목록 refresh는 폼과 frozen body를 유지한다. Form의 shallow UUID 기록/제거는 URL identity만 갱신하고 remount하지 않는다. 탐색 진행 중 전송을 막고 unresolved 접수는 beforeNavigate 차단을 유지한다. 전송 직전 selection query를 지우고 UUID만 남긴다.

설치된 SvelteKit의 shallow replaceState는 page.url을 갱신하지 않으므로 route는 실제 기록에 성공한 공개 canonical query를 별도로 보존한다. 정상 afterNavigate에서는 검증된 entry/page로 이를 다시 동기화한다. 요청 목록의 이전·다음·현재 페이지와 첫 페이지 링크는 이 query 하나를 feature 안에서 사용하며 공용 Pagination의 옛 URL을 재사용하지 않는다. 잘못된 entry에는 링크를 만들지 않는다. 상세의 일반 탐색은 공용 Pagination을 재사용하고 범위 밖 대상·판정 페이지는 해당 키만 0으로 돌리는 실제 링크를 제공한다. 접수증은 어느 목록 페이지 이동으로도 새 폼으로 바뀌지 않는다.

목록·상세는 30초 bounded 읽기와 dispose/세대/늦은 거절 처리를 사용하며 수동 refresh는 비중첩이다. 목록 오류는 폼의 접수 상태를 바꾸지 않는다. 현재 DTO의 ACCEPTED/NO_ACTION·QUEUED, 서버 counts/items/terminal/nullable를 그대로 표시하며 원래 요청 범위와 실제 target 범위를 구분한다. 존재하지 않는 시도 이력·완료/취소 API·자동 polling은 만들지 않는다. 상세 PageLoad와 targetPage/intervalPage의 독립 Pagination을 유지하며 빈 페이지를 대상 전체 0건으로 오판하지 않는다.

### Step 3-2 입력·확인·접수·수동 복구 UI 계약

신규 requests/+page.ts·+page.svelte, range-collections/domain의 range-collection-submission.ts·range-collection-presentation.ts 및 인접 spec, ui의 RangeRequestForm·RangePreviewPanel·RangeRequestConfirmation·RangeReceiptPanel.svelte, tests/e2e/range-collections.e2e.ts만 편집한다. 목록·상세 route·polling·메뉴·auth·공용 transport/ConfirmDialog는 변경하지 않는다.

입력은 KST 분 단위 기간과 실제 6그룹 부분집합을 받으며 UTC 반개구간을 명시한다. 원선택·접수·제외·경합을 그룹별 시간 합계와 실제 구간으로 구분한다. 선택/mode/pageSize 변경·미리보기 취소는 preview generation만 무효화한다. unknown enum이 하나라도 있는 계획, 만료된 계획, 실행 차단 계획으로 확인·접수를 활성화하지 않는다. TTL은 서버 expiresAt을 표시하고 서버가 최종 검증한다. FORCE는 별도 확인이며 제한을 우회하지 않는다.

최초 전송 전에 정규 UUID와 업무 본문을 메모리에 고정하고 UUID만 recoveryKey URL query에 보존한다. 접수 generation은 preview와 별개이며 접수 중·불명확 상태에서는 새 UUID의 접수와 다른 화면 이동을 차단한다. 접수증의 202는 접수이고 실행 완료가 아니며 NO_ACTION은 실행 불필요로 구분한다. 확인된 requestId 취득 후 복구 query를 제거한다.

복구는 수동 GET 1회씩으로 중복 실행하지 않는다. 404는 불명확 상태를 유지한다. 메모리에 원본문이 있을 때만 명시적 같은 요청 재전송을 동일 key·고정 본문으로 허용하며 자동 재시도하지 않는다. 새로고침 후 UUID만 남은 경우 GET-only이고 본문/사유/preview는 URL·storage에 저장하지 않는다. feature 안에서 확인 대화상자의 focus trap·복귀를 보완한다. 실제 API는 브라우저 검증 fixture에서 모두 차단하며 늦은 응답 반영 억제를 물리 HTTP abort 보장으로 표현하지 않는다.

복구 401에서는 현재 복구 탭·UUID를 유지하며 기존 /login을 새 탭으로 여는 동선을 제공한다. 기존 로그인 후 원래 탭에서 수동 GET 확인을 다시 누르게 안내하고 shared auth/CSRF/session 동기화 기능을 추가하지 않는다.

미리보기·접수·복구의 화면 응답 대기는 feature-local 30초 상한을 둔다. 대기 종료는 서버 작업 취소나 실패가 아니며 접수/복구는 원래 UUID·고정 본문을 유지한 불명확 상태로 돌아가 수동 조회를 우선 안내한다. 미리보기는 재조회 가능한 오류다. settle·dispose 때 타이머를 해제하고 await 자체를 끝내며 늦은 성공·거절은 화면을 덮어쓰거나 unhandled rejection을 만들지 않는다. 자동 재요청은 없다.

### Step 3-1 읽기·접수 API/domain 계약

실제 Backend NaraRangeCollectionController/Requests/Responses와 NRC001~010을 기준으로 range-collections/api의 range-collection-api.ts, range-collection-dto.ts, range-collection-parser.ts, range-collection-mapper.ts 및 domain의 range-collection.ts, range-collection-input.ts, range-collection-query.ts, range-collection-error.ts와 인접 spec 4개만 구현한다. UI·route·공용 transport/auth·기존 coverage/helper는 수정하지 않는다. Backend 실행 검증 완료나 활성화를 의미하지 않는다.

preview/create POST와 requests 목록·상세·by-key GET은 공용 same-origin cookie/CSRF transport를 사용한다. 최대 31일 UTC 분 경계와 실제 6그룹, 정규화된 업무 본문, 원선택/접수/제외/경합의 그룹별 시간과 페이지를 구분한다. 전체 preview의 구간 분할·target·요약은 검산하되 페이지화 상세의 보이지 않는 자료를 추정하지 않는다. 모든 202에 실제 requestId/requestKey가 필요하다. request/target/attempt ID는 10진 문자열, 현재 runId JSON Long은 unsafe 정수를 거절하고 Instant 원문 최대 9자리 소수초를 보존한다.

현재 알려진 요청 상태는 ACCEPTED/NO_ACTION, 대상 상태는 QUEUED다. NO_ACTION은 MISSING_ONLY의 전체 실제 인증에 의한 실행 불필요이며 선택 전체를 예약했다는 뜻이 아니다. 서버 terminal과 unknown enum을 보존하고 미지원 상태를 완료로 승격하지 않는다. NRC003 비활성, NRC004 만료, NRC005 계획 변경, NRC006 키 충돌, NRC007 실행 차단, NRC009 미커밋 가능 복구 404, NRC010 근거 오류를 구별한다. 접수 응답 유실은 불명확 상태이며 같은 키/업무 본문을 바꾸지 않는다.

복구 URL에는 canonical lowercase UUID recoveryKey만 허용하고 본문·reason·preview·내부 키를 URL/storage에 보존하지 않는다. requestId 취득 뒤 recovery query 제거와 본문 없는 재진입의 GET-only 복구는 다음 UI 단계의 책임이다. HTTP 408 및 접수 응답 해석 실패/5xx, 복구 404는 접수 불명확으로 남기며 새 key 발급의 근거로 쓰지 않는다. unknown enum이 있는 preview는 다음 UI 단계에서 확인·접수를 활성화하지 않는다. 이 단계는 polling·자동 재POST·dialog를 실행하지 않는다. focused 검증은 정확한 endpoint/body, ID·시각·nullable·unknown·부분 접수·상한·페이지·오류 및 URL 허용 목록을 포함하고 캐시는 worktree에 격리한다.

### Step 2 조건부 완료 표시 보완 계약

30분 칸의 서버 VERIFIED는 확인 대상 부분의 검증 완료다. 미래·유예·일부 관리가 포함되면 칸 본문과 접근성 이름에 `확인 대상분 완료` 및 실제 조건을 함께 표시하고 전체 완료의 초록 대신 정보 톤을 쓴다. 관리 상태가 unknown이면 미확인 문구와 중립 톤을 유지하며, 알려진 FULL이고 미래·유예가 없는 VERIFIED만 기존 완료색을 사용한다. 서버 대표 상태를 재계산하거나 PARTIAL을 새로 만들지 않는다. 미래·유예의 malformed 값은 기존 응답 계약 오류이며 false로 치환하지 않는다.

범위는 collection-coverage-presentation.ts, CoverageSlotGrid.svelte, 인접 spec과 coverage e2e다. 모바일 짧은 조건 문구·전체 aria-label·최소 44px 터치 영역·기존 6/4열 및 키보드 focus를 유지한다. 조건 단독·복합·unknown 관리 상태와 390px/320px에서 문구·색·넘침·접근성 이름을 검증한다. API/auth/POST·공용 설정은 변경하지 않는다.

pnpm check, pnpm lint, pnpm test:unit, pnpm build, git diff --check. Step별 focused Vitest 및 독립 승인 Playwright matrix를 사용한다. 실제 나라장터 수집 실행 없이 fixture/격리 Backend 계약으로 검증한다. Self-audit PASS/FAIL/N/A와 함수별 한국어 주석 근거를 남기고 미해결 FAIL은 독립 test로 넘기지 않는다.

비활성/미배포/인증 오류를 실제 상태로 보여주는 것이 rollback 경계다. 기존 화면 데이터나 저장된 성공 근거를 삭제하지 않는다. 장기 문서 갱신 여부는 최종 inspect만 판단하고 진행 기록은 Linear로 관리한다.

### Step 6 승인: 실제 대상 종료 상태와 서버 활성 대상 수 연결

총괄 승인에 따라 MAT226의 기존 range DTO/parser/domain/presentation, 접수증·목록·상세 UI와 해당 API/presentation/submission/e2e 테스트만 변경한다. Backend 실제 응답의 non-null JSON number `activeTargetCount`를 그대로 보존하며 전체 QUEUED/RUNNING/RETRY_WAIT 수를 현재 페이지에서 추정하지 않는다. ACCEPTED는 접수 사실이고 활성 대상 0이면 처리 종료이며 전체 수집 성공을 뜻하지 않는다. 알려진 종료 응답은 pollAfterSeconds가 명시 null이어야 한다.

SUCCEEDED만 수집 성공으로 표시하고 RETRY_WAIT는 재시도 대기, NEEDS_REVIEW는 검토 필요·자동 처리 종료로 구분한다. 알려진 상태의 terminal/ID/count 모순은 거절하고 미래 enum은 중립으로 보존한다. NEEDS_REVIEW의 준비 전 두 ID 부재 및 준비 후 attempt만 존재하는 응답도 수락한다. 기존 30초 bounded 조회·세대별 늦은 응답 무시·수동 갱신·동일 requestKey 복구를 유지한다. 자동 polling, auth/transport/routes/submission 생산 변경, 새 내부 endpoint 호출은 하지 않는다.

focused unit, check, range browser 검증과 implementation-self-audit를 수행한다. 공유 의존성은 변경하지 않고 검증 캐시를 worktree에 격리한다. 실제 Backend 인증·외부 수집 실행은 검증 범위 밖이다.

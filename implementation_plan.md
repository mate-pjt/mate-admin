# MAT-146 회사 등록 분쟁·이의제기 심사

status: approved
readiness: ready
linear_issue: MAT-146
parent_issue: MAT-143
repository: mate-admin
dependency: MAT-156
baseline: origin/main@1fe1079

## 목적

MAT-156 운영자 API를 사용해 회사 인증 충돌 사건을 조회하고, 이의제기 또는 인증 회사 응답 지연 사건을 안전하게 판정하는 Admin 화면을 제공한다.

## done_when

- `서비스 운영 > 회사 심사 > 등록 분쟁`에서 처리 필요/완료 사건을 server-side page로 조회한다.
- 목록에서 사업자번호, 인증·미인증 회사, 처리 사유, 사건 상태, 대기 시각과 삭제 보호 여부를 확인한다.
- 상세에서 두 회사의 기준 상태, 인증 검증 요약, 문의·이의제기·정리·운영 판정 이력을 필요한 범위만 확인한다.
- 처리 필요 사건에서 인증 유지, 인증 회사 재검토, 잘못된 인증 취소와 미인증 회사 복구를 요청한다.
- 응답 지연 사건에는 인증 취소 선택을 제공하지 않고, 운영자가 구성원 직급·대표자·권한이나 실제 병합을 결정하는 UI를 만들지 않는다.
- stale revision과 네트워크 실패를 안전하게 표시하고, 같은 입력의 재시도는 같은 idempotency key를 사용한다.

## 책임과 흐름

- `features/company-registration-disputes/domain`: Backend enum을 관리자 문구·상태·허용 판정으로 바꾼다.
- `features/company-registration-disputes/api`: Backend DTO를 검증 가능한 Admin model로 변환하고 세 endpoint를 호출한다.
- `features/company-registration-disputes/ui`: 인증 근거, 사건 흐름, 판정 입력을 독립 화면 단위로 표시한다.
- `routes/company-registration-disputes`: URL filter/page를 소유하고 feature 결과를 조합한다.
- 기존 `CLIENT_COMPANY_MANAGE` 권한을 회사 심사 메뉴와 접근 표시 기준으로 재사용한다. Backend가 최종 권한 경계다.

## coding_steps

1. API·표시 정책과 처리 필요/완료 목록
2. 상세 section과 시간순 사건 이력
3. 판정 입력·확인·멱등 재시도
4. focused 검증, 책임·명세 review, 전체 inspect와 Backend 연동 E2E

## allowed_files

- `implementation_plan.md`
- `src/routes/+layout.svelte`
- `src/routes/company-registration-disputes/**`
- `src/lib/features/company-registration-disputes/**`

## non_goals

- Backend 변경
- 기존 mock 기반 회사 상세에 분쟁 사건을 억지로 연결하는 작업
- 사용자 신고·이의제기 접수 화면
- 구성원별 합치기 결과, 직급, 대표자, 권한 편집
- 신규 Admin permission 또는 범용 workflow framework

## risk_checks

- 응답 지연 사건에서 인증 취소가 화면과 요청 양쪽에서 차단되는가
- 판정 요청에 화면이 읽은 revision과 재시도용 idempotency key가 정확히 전달되는가
- 판정 성공 후 최신 상세와 목록으로 갱신되는가
- 민감 문서 원본 위치와 전체 구성원 정보가 화면 model에 존재하지 않는가
- 응답 식별자를 화면에서 산술 연산하지 않고 문자열 view model로 한정하는가
- 필터와 pagination이 URL에 보존되는가

## validation_commands

Focused 구현 검증:

```bash
pnpm check
pnpm test:unit -- src/lib/features/company-registration-disputes
git diff --check
```

Inspect 전체 검증:

```bash
pnpm check
pnpm lint
pnpm test:unit
pnpm build
git diff --check
```

## 승인

- Linear의 제품 계약·화면 구조와 2026-08-28 총괄 대화의 `진행해줘` 승인에 따라 구현한다.

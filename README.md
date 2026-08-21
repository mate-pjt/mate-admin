# Mate Admin

Mate 서비스의 수집·처리 상태를 확인하는 SvelteKit 운영 콘솔입니다.

현재 제공하는 관리자 화면:

- 전체 수집 운영 지표와 최근 실행
- 수집 실행 상태 필터 및 서버 페이지네이션
- 실행별 공고·면허 제한·참가 지역·기초 금액 상태
- 페이지 원문 처리 Job, 시도 횟수, 성공·실패·제외 item 집계
- 실패 원문·item 내역, 재처리 명령, 감사 기록
- A값 구성요소 승인·거절·재처리
- 지역 검색 매핑 근거 검토와 승인
- 실제 관리자 API를 사용하는 공고 목록·상세와 수집·운영 조회
- 선택적 로컬 인증과 production 관리자 세션·권한 UI
- 로딩·빈 결과·권한·서버 오류 상태

브라우저는 `/internal` API를 사용하지 않습니다. 관리자 조회 계약은
[`docs/collection-run-admin-api.md`](docs/collection-run-admin-api.md)에 정리되어 있습니다.
변경 명령·인증·검토 기능을 포함한 전체 계약은
[`docs/admin-api.md`](docs/admin-api.md)에 정리되어 있습니다.

## Requirements

- Node.js 24.19.0
- pnpm 11.19.0

```sh
pnpm install --frozen-lockfile
```

## Local Development

```sh
cp .env.example .env
pnpm dev
```

`PUBLIC_API_BASE_PATH`의 기본 운영 계약은 같은 출처에서 프록시되는 `/api`입니다.
개발 서버는 이 경로를 `MATE_BACKEND_URL`(기본 `http://localhost:8080`)로 전달합니다.
로컬 기본값은 `PUBLIC_ADMIN_AUTH_MODE=disabled`입니다. 실제 배포에서는 `required`로
설정하고 Backend의 HttpOnly session·CSRF·관리자 권한 검사를 함께 활성화해야 합니다.

공고 메뉴는 관리자 목록 API와 공개 상세·독립 section API를 조합합니다. 이전 작업 화면에
남아 있는 `mock` query는 공고 route에서 처리하거나 Backend로 전달하지 않습니다.

## Verification

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm build
```

Playwright 기반은 기본 CI와 분리되어 있습니다. 로컬 브라우저 검증이 필요할 때만
다음 명령을 사용합니다.

```sh
pnpm exec playwright install chromium
pnpm test:e2e
```

## Static Build

```sh
pnpm build
pnpm preview
```

정적 산출물은 `build/`에 생성되며, SPA fallback 파일은 `build/200.html`입니다.

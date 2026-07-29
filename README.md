# Mate Admin

Mate 서비스의 수집 및 처리 상태를 관리하는 SvelteKit 기반 운영 콘솔입니다.

## Requirements

- Node.js 22.20.0
- pnpm 11.3.0

```sh
pnpm install --frozen-lockfile
```

## Local Development

```sh
cp .env.example .env
pnpm dev
```

`PUBLIC_API_BASE_PATH`의 기본 운영 계약은 같은 출처에서 프록시되는 `/api`입니다.
MAT-54에는 Backend 연결과 인증이 포함되지 않습니다.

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

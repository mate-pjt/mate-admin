import { createServer } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import assert from 'node:assert/strict';

// 테스트 전용: 실제 업무 API는 Backend로 전달하고 운영 로그인 대신 합성 세션만 제공한다.
// 내부 인증값은 이 프로세스에만 주입한다. Vite/Playwright/PUBLIC 환경으로 전달하지 않는다.
const COOKIE = 'mate_live_session';
const BODY_LIMIT = 32 * 1024;
const RESPONSE_LIMIT = 8 * 1024 * 1024;
const TIMEOUT_MS = 30_000;
const selfTest = process.argv[2] === '--self-test';
if (process.argv.length > (selfTest ? 3 : 2)) throw new Error('Unsupported relay arguments');
// 자체 검사에서는 실제 환경값을 읽거나 socket을 만들지 않는다.
const configuration = selfTest
	? {
			MATE_LIVE_RELAY_URL: 'http://127.0.0.1:18183',
			MATE_LIVE_BACKEND_URL: 'http://127.0.0.1:18180',
			MATE_LIVE_ADMIN_URL: 'http://127.0.0.1:18184',
			MATE_LIVE_SESSION_KEY: 'a'.repeat(64),
			MATE_LIVE_INTERNAL_API_TOKEN: 'self-test-only-not-an-operational-credential'
		}
	: process.env;

/** DNS나 외부 호스트로 우회할 수 없는 명시적인 loopback HTTP origin만 받는다. */
function loopbackOrigin(name, value = configuration[name]) {
	if (!value) throw new Error(`${name} is required`);
	const url = new URL(value);
	if (
		url.protocol !== 'http:' ||
		!['127.0.0.1', '[::1]'].includes(url.hostname) ||
		!url.port ||
		url.username ||
		url.password ||
		url.pathname !== '/' ||
		url.search ||
		url.hash
	)
		throw new Error(`${name} must be a literal loopback HTTP origin with a port`);
	return url;
}

const listen = loopbackOrigin('MATE_LIVE_RELAY_URL');
const backend = loopbackOrigin('MATE_LIVE_BACKEND_URL');
const app = loopbackOrigin('MATE_LIVE_ADMIN_URL');
if (new Set([listen.origin, backend.origin, app.origin]).size !== 3) {
	throw new Error('Three separate loopback origins are required');
}
const sessionKey = configuration.MATE_LIVE_SESSION_KEY;
const internalToken = configuration.MATE_LIVE_INTERNAL_API_TOKEN;
if (!sessionKey || !/^[a-f0-9]{64}$/.test(sessionKey)) {
	throw new Error('A fresh 64-character test session key is required');
}
if (!internalToken || !/^[\x21-\x7e]{32,4096}$/.test(internalToken)) {
	throw new Error('An isolated Backend credential is required');
}
const csrf = createHash('sha256').update(`csrf:${sessionKey}`).digest('hex');

/** test cookie/token 비교 실패의 원문을 응답이나 로그에 포함하지 않는다. */
function equal(left, right) {
	return (
		typeof left === 'string' &&
		Buffer.byteLength(left) === Buffer.byteLength(right) &&
		timingSafeEqual(Buffer.from(left), Buffer.from(right))
	);
}

/** 테스트에 필요한 읽기와 두 POST만 허용하며 임의 내부 경로를 proxy하지 않는다. */
function allowed(method, path) {
	const root = '/api/v1/admin/nara';
	if (method === 'POST') {
		return (
			path === `${root}/range-collection-previews` || path === `${root}/range-collection-requests`
		);
	}
	if (method !== 'GET') return false;
	return (
		path === `${root}/collection-coverage` ||
		/^\/api\/v1\/admin\/nara\/collection-coverage\/days\/\d{4}-\d{2}-\d{2}$/.test(path) ||
		path === `${root}/range-collection-requests` ||
		/^\/api\/v1\/admin\/nara\/range-collection-requests\/[1-9]\d*$/.test(path) ||
		/^\/api\/v1\/admin\/nara\/range-collection-requests\/by-key\/[a-f0-9-]{36}$/.test(path)
	);
}

/** 외부 페이지·중복 cookie·브라우저 인증 헤더를 거절하고 세션/변경 요청 CSRF를 검산한다. */
function authorized(request) {
	const address = request.socket.remoteAddress;
	if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)) return false;
	if (request.headers.host !== listen.host) return false;
	if (
		Object.keys(request.headers).some(
			(name) =>
				name === 'authorization' ||
				name === 'proxy-authorization' ||
				name.includes('internal') ||
				name.includes('public-token')
		)
	)
		return false;
	const cookies = (request.headers.cookie ?? '')
		.split(';')
		.map((item) => item.trim())
		.filter((item) => item.startsWith(`${COOKIE}=`));
	if (cookies.length !== 1 || !equal(cookies[0].slice(COOKIE.length + 1), sessionKey)) return false;
	if (request.headers['sec-fetch-site'] !== 'same-origin') return false;
	if (request.headers.origin && request.headers.origin !== app.origin) return false;
	try {
		if (new URL(request.headers.referer ?? '').origin !== app.origin) return false;
	} catch {
		return false;
	}
	return (
		request.method !== 'POST' ||
		(request.headers.origin === app.origin && equal(request.headers['x-csrf-token'], csrf))
	);
}

/** 서버 내부 오류/인증값 대신 고정된 테스트 경계 오류만 보낸다. */
function reject(response, status) {
	response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
	response.end(
		JSON.stringify({
			isSuccess: false,
			code: 'LIVE_TEST_RELAY_REJECTED',
			message: 'Test relay rejected request'
		})
	);
}

/** POST 크기를 제한하고 브라우저에서 받은 임의 헤더를 upstream에 복제하지 않는다. */
async function readBody(request) {
	let size = 0;
	const chunks = [];
	for await (const chunk of request) {
		size += chunk.length;
		if (size > BODY_LIMIT) throw new Error('Body limit');
		chunks.push(chunk);
	}
	return Buffer.concat(chunks);
}

/** 압축 해제된 응답도 상한 안에서 읽고 내부 인증값이 응답으로 반사되면 차단한다. */
async function readResponse(upstream) {
	let size = 0;
	const chunks = [];
	for await (const chunk of upstream.body ?? []) {
		size += chunk.length;
		if (size > RESPONSE_LIMIT) throw new Error('Response limit');
		chunks.push(Buffer.from(chunk));
	}
	const body = Buffer.concat(chunks);
	if (body.includes(Buffer.from(internalToken))) throw new Error('Credential reflection');
	return body;
}

/** 허용된 테스트 인증 경계에서 업무 응답을 바꾸지 않고 전달한다. */
async function handle(request, response) {
	try {
		if (!authorized(request)) return reject(response, 403);
		const url = new URL(request.url ?? '', listen.origin);
		if (url.origin !== listen.origin || !request.url?.startsWith('/')) return reject(response, 400);
		if (url.pathname === '/api/v1/admin/auth/session' && request.method === 'GET' && !url.search) {
			response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
			return response.end(
				JSON.stringify({
					isSuccess: true,
					data: {
						user: {
							id: 'live-e2e-admin',
							name: '실제 연동 검증 관리자',
							email: 'live-e2e@example.invalid'
						},
						roles: ['ADMIN'],
						permissions: ['COLLECTION_RUN_READ', 'MANUAL_COLLECTION_OPERATE'],
						csrfToken: csrf,
						expiresAt: null
					}
				})
			);
		}
		if (!allowed(request.method, url.pathname)) return reject(response, 404);
		if (request.method === 'POST' && request.headers['content-type'] !== 'application/json')
			return reject(response, 415);
		const body = await readBody(request);
		if (request.method === 'GET' && body.length) return reject(response, 400);
		const upstream = await fetch(new URL(url.pathname + url.search, backend), {
			method: request.method,
			redirect: 'manual',
			signal: AbortSignal.timeout(TIMEOUT_MS),
			headers: {
				Accept: 'application/json',
				Authorization: `Bearer ${internalToken}`,
				...(request.method === 'POST' ? { 'Content-Type': 'application/json' } : {})
			},
			body: request.method === 'POST' ? body : undefined
		});
		if (upstream.status >= 300 && upstream.status < 400) {
			await upstream.body?.cancel();
			return reject(response, 502);
		}
		if (!upstream.headers.get('content-type')?.includes('application/json')) {
			await upstream.body?.cancel();
			return reject(response, 502);
		}
		const data = await readResponse(upstream);
		// 허용 헤더만 새로 구성하므로 hop-by-hop/Connection 지명 헤더와 Set-Cookie도 전달되지 않는다.
		response.writeHead(upstream.status, {
			'Content-Type': upstream.headers.get('content-type'),
			'Cache-Control': 'no-store',
			...(upstream.headers.has('retry-after')
				? { 'Retry-After': upstream.headers.get('retry-after') }
				: {})
		});
		response.end(data);
	} catch {
		if (!response.headersSent && !response.destroyed) reject(response, 502);
		else response.destroy();
	}
}

/** 네트워크 없이 실제 검사 함수의 허용/거절 분기와 크기 경계를 검증한다. assertion 실패는 nonzero다. */
async function runSelfTest() {
	for (const value of [
		undefined,
		'http://example.invalid:8080',
		'http://localhost:8080',
		'https://127.0.0.1:8080',
		'http://127.0.0.1:8080/path',
		'http://user@127.0.0.1:8080',
		'http://127.0.0.1:8080/?target=other',
		'http://127.0.0.1'
	]) {
		assert.throws(() => loopbackOrigin('SELF_TEST_ORIGIN', value));
	}
	assert.equal(loopbackOrigin('SELF_TEST_ORIGIN', 'http://[::1]:18180').hostname, '[::1]');
	assert.equal(equal('é', 'a'), false);
	const root = '/api/v1/admin/nara';
	for (const path of [
		`${root}/collection-coverage`,
		`${root}/collection-coverage/days/2026-09-01`,
		`${root}/range-collection-requests`,
		`${root}/range-collection-requests/42`,
		`${root}/range-collection-requests/by-key/12345678-1234-1234-1234-123456789abc`
	])
		assert.equal(allowed('GET', path), true);
	for (const path of [`${root}/range-collection-previews`, `${root}/range-collection-requests`])
		assert.equal(allowed('POST', path), true);
	for (const [method, path] of [
		['DELETE', `${root}/range-collection-requests/42`],
		['POST', `${root}/collection-coverage`],
		['GET', '/internal/v1/nara/range-collection/attempts/1'],
		['GET', '/api/v1/admin/auth/login'],
		['GET', `${root}/range-collection-requests/0`],
		['GET', `${root}/range-collection-requests/42/extra`]
	])
		assert.equal(allowed(method, path), false);
	const good = {
		method: 'GET',
		socket: { remoteAddress: '127.0.0.1' },
		headers: {
			host: listen.host,
			cookie: `${COOKIE}=${sessionKey}`,
			referer: `${app.origin}/collection-coverage`,
			'sec-fetch-site': 'same-origin'
		}
	};
	assert.equal(authorized(good), true);
	assert.equal(
		authorized({
			...good,
			method: 'POST',
			headers: { ...good.headers, origin: app.origin, 'x-csrf-token': csrf }
		}),
		true
	);
	for (const headers of [
		{ cookie: '' },
		{ cookie: `${good.headers.cookie}; ${good.headers.cookie}` },
		{ host: 'example.invalid' },
		{ origin: 'http://example.invalid' },
		{ referer: '' },
		{ referer: 'http://example.invalid/' },
		{ 'sec-fetch-site': 'cross-site' },
		{ authorization: 'Bearer browser-value' },
		{ 'x-internal-api-token': 'browser-value' },
		{ 'x-public-token': 'browser-value' }
	]) {
		assert.equal(authorized({ ...good, headers: { ...good.headers, ...headers } }), false);
	}
	assert.equal(authorized({ ...good, socket: { remoteAddress: '192.0.2.1' } }), false);
	assert.equal(authorized({ ...good, method: 'POST' }), false);
	assert.equal(
		authorized({
			...good,
			method: 'POST',
			headers: { ...good.headers, origin: app.origin, 'x-csrf-token': 'wrong' }
		}),
		false
	);
	assert.equal((await readBody([Buffer.alloc(BODY_LIMIT)])).length, BODY_LIMIT);
	await assert.rejects(() => readBody([Buffer.alloc(BODY_LIMIT), Buffer.alloc(1)]));
	assert.equal((await readResponse({ body: [Buffer.from('{}')] })).toString(), '{}');
	await assert.rejects(() =>
		readResponse({ body: [Buffer.alloc(RESPONSE_LIMIT), Buffer.alloc(1)] })
	);
	await assert.rejects(() => readResponse({ body: [Buffer.from(internalToken)] }));
	console.log('Live relay pure security self-test PASS (no sockets or upstream calls)');
}

if (selfTest) {
	await runSelfTest();
} else {
	const server = createServer(handle);
	server.requestTimeout = 10_000;
	server.headersTimeout = 5_000;
	server.setTimeout(35_000, (socket) => socket.destroy());
	server.listen(Number(listen.port), listen.hostname.replace(/^\[|\]$/g, ''), () => {
		console.log('Live test relay ready on configured loopback port');
	});
	server.on('error', () => {
		console.error('Live test relay could not listen');
		process.exitCode = 1;
	});
	for (const signal of ['SIGINT', 'SIGTERM'])
		process.once(signal, () => {
			server.close();
			server.closeAllConnections();
		});
}

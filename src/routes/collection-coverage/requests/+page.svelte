<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate, replaceState } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { resolve } from '$app/paths';
	import { hasPermission } from '$lib/features/auth/domain/admin-session';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import RangeRequestForm from '$lib/features/range-collections/ui/RangeRequestForm.svelte';
	import RangeRequestTable from '$lib/features/range-collections/ui/RangeRequestTable.svelte';
	import { getRangeRequests } from '$lib/features/range-collections/api/range-collection-api';
	import {
		createRangeReader,
		initialRangeReadState
	} from '$lib/features/range-collections/domain/range-collection-read-state';
	import type {
		RangePage,
		RangeRequest
	} from '$lib/features/range-collections/domain/range-collection';
	import {
		parseRangeEntryPage,
		rangeEntryIdentity,
		serializeRangeEntryQuery,
		type RangeEntry
	} from '$lib/features/range-collections/domain/range-collection-entry-query';
	import { rangeErrorMessage } from '$lib/features/range-collections/domain/range-collection-presentation';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let locked = $state(false);
	let navigationBlocked = $state(false);
	let formContext = $state(untrack(() => ({ entry: data.entry, error: data.entryError })));
	let urlEntryIdentity = untrack(() => rangeEntryIdentity(data.entry));
	let canonicalQuery = $state(untrack(queryFromData));
	let formEpoch = $state(0);
	let mounted = $state(false);
	let history = $state(initialRangeReadState<RangePage<RangeRequest>>());
	const listQueryIdentity = $derived(data.query ? `${data.query.page}/${data.query.size}` : null);
	let reader: ReturnType<typeof createRangeReader<RangePage<RangeRequest>>> | null = null;
	/** 목록은 독립 수명으로 읽으며 페이지·오류·새로고침이 폼 controller를 다시 만들지 않는다. */
	onMount(() => {
		reader = createRangeReader((value) => {
			history = value;
		});
		mounted = true;
		return () => {
			reader?.dispose();
		};
	});
	/** URL의 목록 페이지가 바뀔 때만 현재 페이지를 읽는다. 접수 이벤트와 연결하지 않는다. */
	$effect(() => {
		// shallow URL 기록으로 PageData 참조가 바뀌어도 같은 페이지를 자동 재조회하지 않는다.
		if (mounted && listQueryIdentity !== null) untrack(() => void refreshList());
	});
	/** 명시적 entry 탐색만 새 폼으로 반영한다. 목록 페이징·정규화 그룹 순서 차이는 그대로 유지한다. */
	afterNavigate(() => {
		canonicalQuery = queryFromData();
		const identity = rangeEntryIdentity(data.entry);
		if (!locked && identity !== urlEntryIdentity) {
			formContext = { entry: data.entry, error: data.entryError };
			formEpoch++;
			urlEntryIdentity = identity;
		}
	});
	/** 해결되지 않은 접수 UUID를 버리는 탐색을 막으며 창 종료는 브라우저 확인 경계를 사용한다. */
	beforeNavigate((navigation) => {
		if (locked) {
			navigation.cancel();
			navigationBlocked = true;
		}
	});
	/** 업무 본문 없이 UUID만 주소에 기록하고, 접수 ID를 확인하면 복구 query를 제거한다. */
	function recoveryKey(key: string | null) {
		if (canonicalQuery === null) throw new Error('요청 URL을 확인해주세요.');
		const query = parseRangeEntryPage(new URLSearchParams(canonicalQuery));
		const entry: RangeEntry =
			key === null ? { kind: 'blank' } : { kind: 'recovery', requestKey: key };
		const nextQuery = serializeRangeEntryQuery(query, entry).toString();
		replaceState(resolve(`/collection-coverage/requests?${nextQuery}`), page.state);
		// 설치된 SvelteKit의 shallow replaceState는 page.url을 갱신하지 않으므로 실제 기록한 주소를 보존한다.
		canonicalQuery = nextQuery;
		// 자신의 shallow URL 갱신은 다음 페이지 탐색에서도 명시적 새 입력으로 오인하지 않는다.
		urlEntryIdentity = rangeEntryIdentity(entry);
	}
	/** 정상 탐색으로 검증한 공개 URL만 목록 링크의 원본으로 삼고 잘못된 entry에는 링크를 만들지 않는다. */
	function queryFromData(): string | null {
		return data.entry && data.query
			? serializeRangeEntryQuery(data.query, data.entry).toString()
			: null;
	}
	/** 현재 목록만 한 번 다시 읽는다. 읽기 실패가 접수 상태나 frozen body를 바꾸지 않는다. */
	async function refreshList() {
		const query = data.query;
		if (!reader || !query) return;
		await reader.load(`${query.page}/${query.size}`, () => getRangeRequests(fetch, query));
	}
	/** route는 접수 잠금 여부만 받고 비즈니스 본문·API 상태를 소유하지 않는다. */
	function lock(value: boolean) {
		locked = value;
		if (!value) navigationBlocked = false;
	}
</script>

<svelte:head><title>구간 수집 요청 · Mate Admin</title></svelte:head>
<PageHeader
	title="구간 수집 요청"
	description="원선택과 실제 접수 구간을 확인한 뒤 요청합니다. 접수는 실행 완료가 아닙니다."
/>
{#if formContext.error}<p role="alert">
		요청 입력 URL 오류: {rangeErrorMessage(formContext.error)}
	</p>
{:else}
	{#if navigationBlocked}<p role="alert">
			원래 요청을 확인하기 전에는 다른 화면으로 이동할 수 없습니다. 복구 요청 키는 현재 주소에
			보존되어 있습니다.
		</p>{/if}
	{#key formEpoch}<RangeRequestForm
			recoveryKey={formContext.entry?.kind === 'recovery' ? formContext.entry.requestKey : null}
			initialSelection={formContext.entry?.kind === 'selection'
				? formContext.entry.selection
				: null}
			navigationPending={navigating.to !== null}
			canOperate={hasPermission(data.adminSession, 'MANUAL_COLLECTION_OPERATE')}
			onRecoveryKey={recoveryKey}
			onLock={lock}
		/>{/key}
{/if}

<section class="history" aria-labelledby="range-history-title">
	<header>
		<h2 id="range-history-title">접수 요청 목록</h2>
		<button
			type="button"
			disabled={!data.query || history.phase === 'loading' || navigating.to !== null}
			onclick={refreshList}>요청 목록 새로고침</button
		>
	</header>
	{#if data.queryError}<p role="alert">목록 페이지 오류: {rangeErrorMessage(data.queryError)}</p>
	{:else if history.phase === 'loading' || history.phase === 'idle'}<p role="status">
			접수 요청 목록을 읽고 있습니다.
		</p>
	{:else if history.error}<p role="alert">
			목록 조회: {rangeErrorMessage(history.error)}{#if history.waitTimedOut}
				30초 응답 대기가 끝났습니다. 수동으로 다시 조회할 수 있습니다.{/if}
		</p>
	{:else if history.data}<RangeRequestTable
			requests={history.data}
			{canonicalQuery}
			navigationLocked={locked}
		/>{/if}
</section>

<style>
	.history {
		margin-top: 32px;
		min-width: 0;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 12px;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-heading-6);
	}
	button {
		min-height: 44px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		padding: 10px 14px;
		color: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	@media (max-width: 600px) {
		header {
			align-items: stretch;
			flex-direction: column;
		}
	}
</style>

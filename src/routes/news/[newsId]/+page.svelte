<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { userWebBaseUrl } from '$lib/app/config/public-config';
	import { changeAdminNewsPublication, updateAdminNews } from '$lib/features/news/api/news-api';
	import {
		emptyNewsContent,
		type AdminNews,
		newsActionError,
		newsContentOf,
		newsStatusBadge,
		publicNewsLink
	} from '$lib/features/news/domain/news';
	import NewsForm from '$lib/features/news/ui/NewsForm.svelte';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	type PublicationAction = 'publish' | 'unpublish';

	let { data }: PageProps = $props();
	let news = $derived(data.news);
	let form = $state(emptyNewsContent());
	let pending = $state<'save' | PublicationAction | 'reload' | null>(null);
	let confirm = $state<PublicationAction | null>(null);
	let notice = $state<string | null>(null);
	let failure = $state<{ message: string; reload: boolean } | null>(null);

	// 저장·발행 응답이나 새로고침으로 최신 글을 받으면 입력란도 서버에 저장된 내용으로 맞춘다.
	$effect.pre(() => {
		if (news) form = newsContentOf(news);
	});

	const dirty = $derived(
		news !== null && JSON.stringify(newsContentOf(news)) !== JSON.stringify(form)
	);
	const link = $derived(news ? publicNewsLink(userWebBaseUrl, news.id) : null);

	/** 화면이 읽은 revision으로 변경을 한 번 요청하고 응답 글로 화면을 바꾼다. 실패해도 입력은 남기고 재전송하지 않는다. */
	async function run(
		kind: 'save' | PublicationAction,
		request: (current: AdminNews) => Promise<AdminNews>,
		done: string
	) {
		if (!news || pending) return;
		pending = kind;
		notice = failure = null;
		try {
			news = await request(news);
			notice = done;
		} catch (error) {
			failure = newsActionError(error);
		} finally {
			pending = null;
		}
	}

	const save = () =>
		run(
			'save',
			(current) => updateAdminNews(fetch, current.id, current.revision, form),
			'저장했습니다.'
		);

	/** 확인 창에서 고른 발행·게시 중단을 요청한다. */
	function changePublication() {
		const action = confirm;
		confirm = null;
		if (!action) return;
		run(
			action,
			(current) => changeAdminNewsPublication(fetch, current.id, current.revision, action),
			action === 'publish' ? '발행했습니다. 사용자 웹에 공개되었습니다.' : '게시를 중단했습니다.'
		);
	}

	/** 다른 관리자의 변경을 받아 오기 위해 글을 다시 읽는다. 저장하지 않은 입력은 버린다.
	 * 최신 revision이 도착할 때까지 버튼과 입력란을 막아 옛 revision으로 다시 요청하지 않게 한다. */
	async function reload() {
		if (pending) return;
		pending = 'reload';
		notice = null;
		try {
			await invalidateAll();
		} finally {
			failure = null;
			pending = null;
		}
	}
</script>

<PageHeader eyebrow="서비스 운영 · 메이트 소식" title={news?.title ?? '메이트 소식'}>
	{#snippet actions()}<a class="button" href={resolve('/news')}>목록으로</a>{/snippet}
</PageHeader>

{#if data.loadError || !news}
	<PageState
		title={data.loadError?.title ?? '메이트 소식을 찾을 수 없습니다.'}
		description={data.loadError?.description ?? '목록에서 다시 확인해주세요.'}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else}
	<p class="meta">
		<StatusBadge {...newsStatusBadge[news.status]} />
		<span>revision {news.revision}</span>
		<span>최초 발행 {formatDateTime(news.firstPublishedAt)}</span>
		<span>최근 발행 {formatDateTime(news.publishedAt)}</span>
		<span>게시 중단 {formatDateTime(news.unpublishedAt)}</span>
		<span>최근 수정 {formatDateTime(news.updatedAt)}</span>
	</p>
	{#if news.status === 'PUBLISHED' && link}
		<p class="meta">
			공개 주소
			{#if link.href}
				<!-- 사용자 웹은 이 앱 밖의 주소라 resolve()를 거치지 않는다. -->
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={link.href} target="_blank" rel="noopener noreferrer">{link.text}</a>
			{:else}
				<code>{link.text}</code>
			{/if}
		</p>
	{/if}
	{#if notice}<p class="notice" role="status">{notice}</p>{/if}

	<NewsForm
		bind:content={form}
		submitLabel="저장"
		pending={pending !== null}
		saving={pending === 'save'}
		error={failure?.message}
		onsubmit={save}
	>
		{#if failure?.reload}<button type="button" disabled={pending !== null} onclick={reload}
				>{pending === 'reload' ? '불러오는 중…' : '새로고침'}</button
			>{/if}
		<!-- 게시 중단·발행 응답은 입력란을 서버 내용으로 바꾸므로 저장하지 않은 변경이 있으면 둘 다 막는다. -->
		{#if dirty}<small class="hint"
				>저장하지 않은 변경이 있어 {news.status === 'PUBLISHED' ? '게시를 중단' : '발행'}할 수
				없습니다.</small
			>{/if}
		{#if news.status === 'PUBLISHED'}
			<button
				type="button"
				disabled={pending !== null || dirty}
				onclick={() => (confirm = 'unpublish')}
				>{pending === 'unpublish' ? '요청 중…' : '게시 중단'}</button
			>
		{:else}
			<button
				type="button"
				disabled={pending !== null || dirty}
				onclick={() => (confirm = 'publish')}>{pending === 'publish' ? '요청 중…' : '발행'}</button
			>
		{/if}
	</NewsForm>

	<ConfirmDialog
		open={confirm !== null}
		title={confirm === 'unpublish' ? '게시를 중단할까요?' : '이 소식을 발행할까요?'}
		description={confirm === 'unpublish'
			? '사용자 웹 목록에서 숨기고 공개 주소는 더 이상 열리지 않습니다. 이미 보낸 알림 기록은 지우지 않습니다.'
			: news.firstPublishedAt
				? '사용자 웹에 다시 공개합니다. 첫 발행이 아니라서 새 알림은 보내지 않습니다.'
				: '사용자 웹에 바로 공개합니다. 첫 발행이라 사용자 인앱 알림 발송도 예약됩니다.'}
		confirmLabel={confirm === 'unpublish' ? '게시 중단' : '발행'}
		confirming={pending === 'publish' || pending === 'unpublish'}
		onconfirm={changePublication}
		oncancel={() => (confirm = null)}
	/>
{/if}

<style>
	.button {
		padding: 8px 12px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		font-weight: var(--font-weight-semibold);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 16px;
		margin: 16px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}
	.hint {
		align-self: center;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.notice {
		margin: 16px 0 0;
		padding: 12px 14px;
		border-radius: 8px;
		background: var(--primary-100);
		color: var(--primary-800);
	}
</style>

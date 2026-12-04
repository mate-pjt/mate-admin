<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { createAdminNews } from '$lib/features/news/api/news-api';
	import { emptyNewsContent, newsActionError } from '$lib/features/news/domain/news';
	import NewsForm from '$lib/features/news/ui/NewsForm.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';

	let content = $state(emptyNewsContent());
	let pending = $state(false);
	let error = $state<string | null>(null);

	/** 입력한 내용으로 비공개 초안을 한 번 만들고, 성공하면 그 글의 수정·발행 화면으로 옮긴다. */
	async function create() {
		pending = true;
		error = null;
		try {
			const created = await createAdminNews(fetch, content);
			await goto(resolve(`/news/${created.id}`), { replaceState: true });
		} catch (failure) {
			error = newsActionError(failure).message;
		} finally {
			pending = false;
		}
	}
</script>

<PageHeader
	eyebrow="서비스 운영 · 메이트 소식"
	title="새 소식 작성"
	description="초안으로 저장합니다. 사용자에게는 발행한 뒤에만 보입니다."
/>

<NewsForm bind:content submitLabel="초안 저장" {pending} {error} onsubmit={create} />

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import AdminAccountManager from '$lib/features/admin-accounts/ui/AdminAccountManager.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	eyebrow="관리"
	title="관리자·권한"
	description="최고 관리자는 모든 화면과 관리자 계정을, 운영자는 관리자 계정을 뺀 모든 화면을 사용합니다."
/>
{#if !data.allowed}<PageState
		title="접근 권한이 없습니다"
		description="관리자 계정 관리는 최고 관리자만 할 수 있습니다."
	/>
{:else if data.loadError}<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.accounts}<AdminAccountManager accounts={data.accounts} />{/if}

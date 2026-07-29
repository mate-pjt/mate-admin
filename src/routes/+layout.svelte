<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Mate Admin</title>
	<meta name="description" content="Mate 서비스의 수집 및 처리 상태를 관리하는 운영 콘솔" />
</svelte:head>

{@render children()}

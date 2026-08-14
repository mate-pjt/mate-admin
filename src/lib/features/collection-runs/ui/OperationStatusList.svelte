<script lang="ts">
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import {
		collectionOperationLabel,
		collectionOperationStatusLabel,
		statusTone
	} from '../domain/collection-run-labels';
	import {
		collectionOperations,
		type CollectionRunOperationSummary
	} from '../domain/collection-run';

	let {
		operations,
		showLabels = false
	}: {
		operations: Pick<CollectionRunOperationSummary, 'operation' | 'status'>[];
		showLabels?: boolean;
	} = $props();

	const orderedOperations = $derived(
		collectionOperations.map((operation) => ({
			operation,
			status: operations.find((item) => item.operation === operation)?.status
		}))
	);
</script>

<div class:with-labels={showLabels} class="operation-statuses">
	{#each orderedOperations as item (item.operation)}
		<div class="operation">
			{#if showLabels}<span>{collectionOperationLabel(item.operation)}</span>{/if}
			{#if item.status}
				<StatusBadge
					label={showLabels
						? collectionOperationStatusLabel(item.status)
						: `${collectionOperationLabel(item.operation)} · ${collectionOperationStatusLabel(item.status)}`}
					tone={statusTone(item.status)}
					compact
				/>
			{:else}
				<StatusBadge
					label={showLabels ? '미등록' : `${collectionOperationLabel(item.operation)} · 미등록`}
					tone="neutral"
					compact
				/>
			{/if}
		</div>
	{/each}
</div>

<style>
	.operation-statuses {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
	}

	.operation-statuses.with-labels {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}

	.operation {
		display: grid;
		gap: 6px;
	}

	.operation > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	@media (max-width: 920px) {
		.operation-statuses.with-labels {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>

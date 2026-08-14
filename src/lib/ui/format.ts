const dateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
	timeZone: 'Asia/Seoul'
});

const compactDateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
	timeZone: 'Asia/Seoul'
});

const numberFormatter = new Intl.NumberFormat('ko-KR');

export function formatDateTime(value: string | null): string {
	return value ? dateTimeFormatter.format(new Date(value)) : '—';
}

export function formatEffectiveDateTime(value: string | null): string {
	if (!value) return '—';
	const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	return dateOnly ? `${dateOnly[1]}. ${dateOnly[2]}. ${dateOnly[3]}.` : formatDateTime(value);
}

export function formatCompactDateTime(value: string | null): string {
	return value ? compactDateTimeFormatter.format(new Date(value)) : '—';
}

export function formatCollectionWindow(start: string, end: string): string {
	return `${formatCompactDateTime(start)} – ${formatCompactDateTime(end)}`;
}

export function formatNumber(value: number): string {
	return numberFormatter.format(value);
}

export function formatDuration(start: string, end: string | null): string {
	if (!end) {
		return '진행 중';
	}

	const duration = Math.max(0, new Date(end).getTime() - new Date(start).getTime());
	const totalSeconds = Math.round(duration / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	return minutes > 0 ? `${minutes}분 ${seconds}초` : `${seconds}초`;
}

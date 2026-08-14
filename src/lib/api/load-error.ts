import { ApiError } from './api-error';

export interface LoadError {
	status: number;
	title: string;
	description: string;
	traceId?: string;
}

interface LoadErrorOptions {
	notFound?: {
		title: string;
		description: string;
	};
}

export function toLoadError(error: unknown, options: LoadErrorOptions = {}): LoadError {
	if (!(error instanceof ApiError)) {
		return {
			status: 0,
			title: '운영 데이터를 불러오지 못했습니다.',
			description: '네트워크 연결을 확인한 뒤 다시 시도해주세요.'
		};
	}

	if (error.status === 401) {
		return {
			status: error.status,
			title: '로그인이 필요합니다.',
			description: '관리자 로그인 후 다시 접속해주세요.',
			traceId: error.traceId
		};
	}

	if (error.status === 403) {
		return {
			status: error.status,
			title: '접근 권한이 없습니다.',
			description: '이 화면을 볼 수 있는 관리자 권한을 확인해주세요.',
			traceId: error.traceId
		};
	}

	if (error.status === 404) {
		return {
			status: error.status,
			title: options.notFound?.title ?? '요청한 데이터를 찾을 수 없습니다.',
			description:
				options.notFound?.description ?? '요청 주소와 조회 조건이 올바른지 확인해주세요.',
			traceId: error.traceId
		};
	}

	return {
		status: error.status,
		title: '운영 데이터를 불러오지 못했습니다.',
		description: error.message,
		traceId: error.traceId
	};
}

import { getJson, patchJson, postJson } from '$lib/api/http-client';
import type {
	AdminAccount,
	AdminAccountChange,
	NewAdminAccount,
	TemporaryPassword
} from '../domain/admin-account';

type Fetch = typeof fetch;

const PATH = '/v1/admin/admin-accounts';

/** 등록된 관리자 계정 전체를 Backend 순서(id 오름차순)대로 조회한다. 최고 관리자만 허용된다. */
export async function listAdminAccounts(fetcher: Fetch): Promise<AdminAccount[]> {
	return (await getJson<{ items: AdminAccount[] }>(fetcher, PATH)).items;
}

/**
 * 입력한 이메일과 역할로 활성 관리자 계정을 만든다. 이메일 정리(공백·대소문자)는 Backend가 한다.
 * 이미 있는 이메일(409)이나 잘못된 이메일(400)은 Backend 문구를 담은 ApiError로 전달된다.
 */
export function createAdminAccount(
	fetcher: Fetch,
	account: NewAdminAccount
): Promise<AdminAccount> {
	return postJson<AdminAccount>(fetcher, PATH, account);
}

/**
 * 관리자 계정의 역할이나 상태(비활성화·다시 활성화)를 바꾼다.
 * 활성 최고 관리자가 한 명도 남지 않게 되는 변경은 Backend가 409로 거절한다.
 */
export function updateAdminAccount(
	fetcher: Fetch,
	id: number,
	change: AdminAccountChange
): Promise<AdminAccount> {
	return patchJson<AdminAccount>(fetcher, `${PATH}/${id}`, change);
}

/**
 * 관리자 계정에 24시간짜리 임시 비밀번호를 새로 발급한다. 최고 관리자만 허용된다.
 * 발급하면 앞 비밀번호는 더 이상 맞지 않고, 그 계정의 열린 로그인은 모두 끝나며, 실패 잠금도 풀린다.
 * 응답의 비밀번호는 다시 조회할 수 없으므로 호출한 화면이 한 번만 보여 주고 버린다.
 */
export function issueTemporaryPassword(fetcher: Fetch, id: number): Promise<TemporaryPassword> {
	return postJson<TemporaryPassword>(fetcher, `${PATH}/${id}/temporary-password`);
}

import { env } from '$env/dynamic/public';
import { normalizeApiBasePath } from './api-base-path';

export const apiBasePath = normalizeApiBasePath(env.PUBLIC_API_BASE_PATH);

// Hello Khata OS - API Client
// হ্যালো খাতা - এপিআই ক্লায়েন্ট

import { useSessionStore } from '@/stores/sessionStore';
import { useUiStore } from '@/stores/uiStore';
import { useBranchStore } from '@/stores/branchStore';
import { WEB_API_BASE_URL } from './api-url';
import type { ApiResponse, ApiError } from '@/types';

// Base URL from shared environment configuration
const BASE_URL = WEB_API_BASE_URL;


// Request options type
class ApiClientError extends Error {
  constructor(public readonly apiError: ApiError, public readonly status: number) {
    super(apiError.message);
    this.name = 'ApiClientError';
  }
}
interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  // Override branch context for specific requests
  branchId?: string | null;
}

// Build URL with query params
function buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(`${BASE_URL}${endpoint}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

// Main API client function
async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { params, branchId: overrideBranchId, ...fetchOptions } = options;
  const url = buildUrl(endpoint, params);

  // Get session data from store
  const sessionState = useSessionStore.getState();
  const token = sessionState.token;
  const businessId = sessionState.business?.id;
  const userId = sessionState.user?.id;
  const userRole = sessionState.user?.role;
  const language = useUiStore.getState().language;

  // Get branch context from store
  const branchState = useBranchStore.getState();
  // Use override branchId if provided, otherwise use current branch from store
  const branchId = overrideBranchId !== undefined ? overrideBranchId : branchState.currentBranchId;

  // Default headers
  const isFormDataBody =
    typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  const headers: HeadersInit = {
    ...(isFormDataBody ? {} : { 'Content-Type': 'application/json' }),
    'Accept-Language': language,
    ...fetchOptions.headers,
  };

  // Add auth headers if session exists
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  
  // Add business ID for multi-tenant isolation
  if (businessId) {
    (headers as Record<string, string>)['x-business-id'] = businessId;
  }
  
  // Add user ID for audit trail
  if (userId) {
    (headers as Record<string, string>)['x-user-id'] = userId;
  }

  // Add user role for access control
  if (userRole) {
    (headers as Record<string, string>)['x-user-role'] = userRole;
  }

  // Add branch ID for branch-scoped operations
  // null means "All Branches" mode for reporting
  if (branchId !== undefined) {
    (headers as Record<string, string>)['x-branch-id'] = branchId || '';
  }

  try {
    let response = await fetch(url, {
      ...fetchOptions,
      headers,
      credentials: 'include',
    });

    if (response.status === 401) {
      const { performWebCookieRefresh, runSharedWebSessionRefresh } = await import(
        './authRefreshCoordinator'
      );
      const before = useSessionStore.getState();
      const key = `${before.user?.id ?? 'anon'}:${before.business?.id ?? 'none'}:${before.sessionEpoch ?? 0}`;
      const refreshed = await runSharedWebSessionRefresh(key, () =>
        performWebCookieRefresh(fetch),
      );
      if (refreshed.ok) {
        if (refreshed.accessToken) {
          useSessionStore.setState({ token: refreshed.accessToken });
          (headers as Record<string, string>)['Authorization'] = `Bearer ${refreshed.accessToken}`;
        }
        response = await fetch(url, {
          ...fetchOptions,
          headers,
          credentials: 'include',
        });
      } else if (refreshed.status === 401 || refreshed.status === 403) {
        useSessionStore.getState().logout();
        window.location.reload();
      }
    }

    const data: ApiResponse<T> = await response.json();

    if (!response.ok || !data.success) {
      throw new ApiClientError(
        data.error || {
          code: 'UNKNOWN_ERROR',
          message: 'An unknown error occurred',
        },
        response.status
      );
    }

    return data;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    // Network error
    const networkError: ApiError = {
      code: 'NETWORK_ERROR',
      message: 'Network error. Please check your connection.',
      messageBn: 'নেটওয়ার্ক ত্রুটি। অনুগ্রহ করে আপনার সংযোগ পরীক্ষা করুন।',
    };

    throw new ApiClientError(networkError, 0);
  }
}

// HTTP method helpers
export const api = {
  get: <T>(endpoint: string, params?: Record<string, string | number | boolean | undefined>) =>
    apiRequest<T>(endpoint, { method: 'GET', params }),

  post: <T>(endpoint: string, body?: unknown, branchId?: string | null) =>
    apiRequest<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      branchId,
    }),

  postForm: <T>(
    endpoint: string,
    body: FormData,
    branchId?: string | null,
    headers?: HeadersInit,
  ) =>
    apiRequest<T>(endpoint, {
      method: 'POST',
      body,
      branchId,
      headers,
    }),
};

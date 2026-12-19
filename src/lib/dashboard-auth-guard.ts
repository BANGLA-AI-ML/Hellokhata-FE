export type DashboardAccessState =
  | 'loading'
  | 'redirect_login'
  | 'authenticated';

/**
 * Pure access-state resolver for `DashboardLayout`.
 * Keeps `loading` active until both client mount and session hydration finish
 * so unauthenticated redirects never fire prematurely during SSR or hydration.
 */
export function resolveDashboardAccessState(params: {
  mounted: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
}): DashboardAccessState {
  if (!params.mounted || params.isLoading) {
    return 'loading';
  }
  if (!params.isAuthenticated) {
    return 'redirect_login';
  }
  return 'authenticated';
}

// Hello Khata - Session Store
// হ্যালো খাতা - সেশন স্টোর

import { create } from 'zustand';
import type { BusinessType } from '@/types';
import { persist, createJSONStorage } from 'zustand/middleware';
import { WEB_API_ORIGIN } from '@/lib/api-url';

// ─── Domain Types ─────────────────────────────────────────────────────────────

export type UserRole = 'owner' | 'manager' | 'staff';

export type PlanType = 'free' | 'starter' | 'growth' | 'intelligence';

export interface User {
  id: string;
  branchId: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
}

export interface Business {
  id: string;
  name: string;
  logo: string | null;
  currency: string;
  type?: BusinessType;
}

export interface FeatureFlags {
  aiAssistant: boolean;
  multiStaff: boolean;
  advancedReports: boolean;
  dataExport: boolean;
  unlimitedItems: boolean;
  unlimitedParties: boolean;
  multiBranch: boolean;
  creditControl: boolean;
  auditTrail: boolean;
  advancedPricing: boolean;
  healthScore: boolean;
  reconciliation: boolean;
  staffPerformance: boolean;
  deadStockAnalysis: boolean;
  globalSearch: boolean;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  accessToken: string;
  user: {
    id: string;
    branchId: string;
    name: string;
    phone: string;
    role: UserRole;
    email?: string;
  };
  business: {
    id: string;
    name: string;
    logo: string | null;
    currency: string;
    type?: BusinessType;
  };
}


// ─── Store Interface ──────────────────────────────────────────────────────────

interface SessionState {
  // State
  user: User | null;
  token: string | null;        // mapped from server's accessToken
  business: Business | null;
  plan: PlanType;              // not returned by server — derived or fetched separately
  features: FeatureFlags;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionEpoch: number;

  // Actions
  setSessionFromAuthResponse: (response: AuthResponse) => void;
  updateUser: (user: Partial<User>) => void;
  updateBusiness: (business: Partial<Business>) => void;
  setPlan: (plan: PlanType) => void;
  setFeatures: (features: FeatureFlags) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

const getDefaultFeatures = (plan: PlanType): FeatureFlags => {
  switch (plan) {
    case 'intelligence':
      return {
        aiAssistant: true,
        multiStaff: true,
        advancedReports: true,
        dataExport: true,
        unlimitedItems: true,
        unlimitedParties: true,
        multiBranch: true,
        creditControl: true,
        auditTrail: true,
        advancedPricing: true,
        healthScore: true,
        reconciliation: true,
        staffPerformance: true,
        deadStockAnalysis: true,
        globalSearch: true,
      };
    case 'growth':
      return {
        aiAssistant: true,
        multiStaff: true,
        advancedReports: true,
        dataExport: true,
        unlimitedItems: true,
        unlimitedParties: true,
        multiBranch: true,
        creditControl: true,
        auditTrail: false,
        advancedPricing: false,
        healthScore: true,
        reconciliation: true,
        staffPerformance: true,
        deadStockAnalysis: true,
        globalSearch: true,
      };
    case 'starter':
      return {
        aiAssistant: true,
        multiStaff: false,
        advancedReports: false,
        dataExport: true, // CSV only
        unlimitedItems: true,
        unlimitedParties: false,
        multiBranch: false,
        creditControl: true,
        auditTrail: false,
        advancedPricing: false,
        healthScore: false,
        reconciliation: false,
        staffPerformance: false,
        deadStockAnalysis: true,
        globalSearch: true,
      };
    case 'free':
    default:
      return {
        aiAssistant: true, // Limited to 3/day
        multiStaff: false,
        advancedReports: false,
        dataExport: false,
        unlimitedItems: false,
        unlimitedParties: false,
        multiBranch: false,
        creditControl: false,
        auditTrail: false,
        advancedPricing: false,
        healthScore: false,
        reconciliation: false,
        staffPerformance: false,
        deadStockAnalysis: false,
        globalSearch: true,
      };
  }
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      business: null,
      plan: 'free',
      features: getDefaultFeatures('free'),
      isAuthenticated: false,
      isLoading: true,
      sessionEpoch: 0,

      setSessionFromAuthResponse: (response: AuthResponse) => {
        const prevBusinessId = get().business?.id;
        const prevUserId = get().user?.id;
        const isSameIdentity =
          Boolean(prevBusinessId) &&
          Boolean(prevUserId) &&
          prevBusinessId === response.business.id &&
          prevUserId === response.user.id;
        const nextPlan: PlanType = isSameIdentity ? (get().plan ?? 'free') : 'free';

        set({
          token: response.accessToken,
          user: {
            id: response.user.id,
            branchId: response.user.branchId,
            name: response.user.name,
            phone: response.user.phone,
            role: response.user.role,
            email: response.user.email ?? ''
          },
          business: {
            id: response.business.id,
            name: response.business.name,
            logo: response.business.logo,
            currency: response.business.currency,
            type: response.business.type,
          },
          plan: nextPlan,
          features: getDefaultFeatures(nextPlan),
          isAuthenticated: true,
          isLoading: false,
          sessionEpoch: (get().sessionEpoch ?? 0) + 1,
        });
      },

      updateUser: (userData: Partial<User>) => {
        const currentUser = get().user;
        if (currentUser) {
          const idChanged = userData.id !== undefined && userData.id !== currentUser.id;
          set({
            user: { ...currentUser, ...userData },
            ...(idChanged ? { sessionEpoch: (get().sessionEpoch ?? 0) + 1 } : {}),
          });
        }
      },

      updateBusiness: (businessData: Partial<Business>) => {
        const currentBusiness = get().business;
        if (currentBusiness) {
          const idChanged =
            businessData.id !== undefined && businessData.id !== currentBusiness.id;
          set({
            business: { ...currentBusiness, ...businessData },
            ...(idChanged ? { sessionEpoch: (get().sessionEpoch ?? 0) + 1 } : {}),
          });
        }
      },

      setPlan: (plan: PlanType) => {
        set({ plan, features: getDefaultFeatures(plan) });
      },

      setFeatures: (features: FeatureFlags) => set({ features }),

      logout: () => {
        const prevState = get();
        const wasAuthenticated = prevState.isAuthenticated;
        const prevToken = prevState.token;
        const nextEpoch = (prevState.sessionEpoch ?? 0) + 1;

        set({
          user: null,
          token: null,
          business: null,
          plan: 'free',
          features: getDefaultFeatures('free'),
          isAuthenticated: false,
          isLoading: false,
          sessionEpoch: nextEpoch,
        });

        if (
          typeof window !== 'undefined' &&
          typeof fetch === 'function' &&
          wasAuthenticated
        ) {
          const controller = new AbortController();
          const unsubscribe = useSessionStore.subscribe((next) => {
            if (next.isAuthenticated && next.sessionEpoch !== nextEpoch) {
              controller.abort();
            }
          });
          void fetch(`${WEB_API_ORIGIN}/api/auth/logout`, {
            method: 'POST',
            credentials: 'include',
            signal: controller.signal,
            headers: prevToken
              ? { Authorization: `Bearer ${prevToken}` }
              : undefined,
          })
            .catch(() => {})
            .finally(() => {
              unsubscribe();
            });
        }
      },

      setLoading: (loading: boolean) => set({ isLoading: loading }),

      // Call this after setSessionFromAuthResponse to sync real plan & features from server

    }),
    {
      name: 'hello-khata-session',
      storage: createJSONStorage(() => localStorage),
      // Never persist sensitive access tokens in localStorage; rely on HttpOnly cookies
      // across reloads while keeping any active token strictly in memory.
      partialize: (state) => ({
        user: state.user,
        business: state.business,
        plan: state.plan,
        features: state.features,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.token = null;
          state.isLoading = false;
        }
        try {
          if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem('hello-khata-session');
            if (raw && raw.includes('"token"')) {
              const parsed = JSON.parse(raw) as { state?: Record<string, unknown> };
              if (parsed?.state && 'token' in parsed.state) {
                delete parsed.state.token;
                localStorage.setItem('hello-khata-session', JSON.stringify(parsed));
              }
            }
          }
        } catch {}
      },
    }
  )
);

// ─── Helper Hooks ─────────────────────────────────────────────────────────────

export const useUser = () => useSessionStore((s) => s.user);
export const useBusiness = () => useSessionStore((s) => s.business);
export const usePlan = () => useSessionStore((s) => s.plan);
export const useFeatures = () => useSessionStore((s) => s.features);
export const useIsAuthenticated = () => useSessionStore((s) => s.isAuthenticated);
export const useIsOwner = () => useSessionStore((s) => s.user?.role === 'owner');
export const useIsManager = () => useSessionStore((s) =>
  s.user?.role === 'owner' || s.user?.role === 'manager'
);
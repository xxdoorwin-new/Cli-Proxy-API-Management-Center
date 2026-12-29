import { apiClient } from './client';
import type { UserPrincipal, UserRegistrationRequest, UserSession } from '@/types';

export interface UserAPIKey {
  id: string;
  user_id: string;
  name: string;
  prefix: string;
  api_key?: string;
  status: string;
  configured_key_fingerprint: string;
  configured_key_present: boolean;
  created_at: string;
  updated_at: string;
  expires_at?: string;
  last_used_at?: string;
}

export interface ConfiguredAPIKey {
  fingerprint: string;
  prefix: string;
  state?: 'available' | 'assigned_to_selected_user' | 'assigned_to_other_user';
  assigned: boolean;
  assigned_user_id?: string;
  assigned_username?: string;
  assigned_display_name?: string;
  assigned_key_id?: string;
  assigned_key_name?: string;
  assigned_status?: string;
  selected_user_id?: string;
  last_used_at?: string;
  configured_present: boolean;
}

export interface UserManagementSettings {
  enabled: boolean;
  allow_user_view_total_remaining: boolean;
}

export interface ModelPolicy {
  subject_type: string;
  subject_id: string;
  allow_all: boolean;
  models: string[];
  disabled_models: string[];
}

export interface QuotaSummary {
  user_id: string;
  period: string;
  limit_credits: number;
  used_credits: number;
  remaining_credits: number;
  period_start: string;
  period_end: string;
  billing_cost?: BillingCost;
}

export interface BillingCost {
  usd: number | null;
  unpriced_requests: number;
}

export interface UsageLedgerRow {
  id: string;
  user_id: string;
  api_key_id: string;
  request_id: string;
  provider: string;
  model: string;
  model_alias: string;
  input_tokens: number;
  output_tokens: number;
  cached_tokens: number;
  reasoning_tokens: number;
  total_tokens: number;
  image_count: number;
  credit_cost: number;
  status: string;
  error_code?: string;
  latency_millis: number;
  created_at: string;
}

export interface UsageSummary {
  quota: QuotaSummary;
  recent_usage: UsageLedgerRow[];
  total: number;
}

export type TrafficMetric = 'tokens' | 'credits' | 'requests';
export type TrafficGroupBy = 'provider' | 'model';
export type TrafficGranularity = 'day' | 'hour';

export interface TrafficSummary {
  total_tokens: number;
  total_credits: number;
  requests: number;
  active_users: number;
  failed_requests: number;
}

export interface TrafficUserRankingSeries {
  key: string;
  provider?: string;
  model?: string;
  other?: boolean;
  total_tokens: number;
  total_credits: number;
  requests: number;
}

export interface TrafficUserRanking {
  user_id: string;
  username: string;
  display_name?: string;
  total_tokens: number;
  total_credits: number;
  requests: number;
  series?: TrafficUserRankingSeries[];
}

export interface TrafficDailyPoint {
  date: string;
  total_tokens: number;
  total_credits: number;
  requests: number;
}

export interface TrafficSeries {
  key: string;
  provider?: string;
  model?: string;
  other?: boolean;
  total_tokens: number;
  total_credits: number;
  requests: number;
  points: TrafficDailyPoint[];
}

export interface TrafficStatistics {
  period_start: string;
  period_end: string;
  time_zone: string;
  granularity: string;
  summary: TrafficSummary;
  ranking?: TrafficUserRanking[];
  daily: TrafficDailyPoint[];
  series: TrafficSeries[];
  model_tokens?: Record<string, number>;
  providers: string[];
  models: string[];
  has_estimated_total: boolean;
  recent_requests: TrafficRequest[];
}

export interface TrafficRequest {
  id: string;
  username: string;
  display_name?: string;
  provider: string;
  model: string;
  model_alias?: string;
  total_tokens: number;
  credit_cost: number;
  status: string;
  latency_millis: number;
  created_at: string;
}

export interface TrafficStatisticsParams {
  from?: string;
  to?: string;
  timeZone?: string;
  provider?: string;
  model?: string;
  status?: string;
  groupBy?: TrafficGroupBy;
  granularity?: TrafficGranularity;
}

function trafficStatisticsQuery(params: TrafficStatisticsParams = {}): string {
  const search = new URLSearchParams();
  const timeZone = params.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (params.from) search.set('from', params.from);
  if (params.to) search.set('to', params.to);
  if (timeZone) search.set('time_zone', timeZone);
  if (params.provider) search.set('provider', params.provider);
  if (params.model) search.set('model', params.model);
  if (params.status) search.set('status', params.status);
  if (params.groupBy) search.set('group_by', params.groupBy);
  if (params.granularity) search.set('granularity', params.granularity);
  return search.toString();
}

export interface QuotaPolicy {
  user_id: string;
  period: string;
  limit_credits: number;
  created_at: string;
  updated_at: string;
}

export interface PricingRule {
  model: string;
  input_credits_per_million_tokens: number;
  output_credits_per_million_tokens: number;
  cached_credits_per_million_tokens: number;
  reasoning_credits_per_million_tokens: number;
  image_credits: number;
  request_credits: number;
  created_at: string;
  updated_at: string;
}

export const userSessionApi = {
  register: (request: Omit<UserRegistrationRequest, 'apiBase'>) =>
    apiClient.postRoot<{ user: UserPrincipal }>('/v0/user/register', request, {
      headers: { 'X-CPA-Skip-Auth': 'true' },
    }),

  login: (identity: string, password: string) =>
    apiClient.postRoot<{ session: UserSession }>('/v0/user/login', { identity, password }),

  session: (signal?: AbortSignal) =>
    apiClient.get<{ session: UserSession }>('/v0/user/session', { signal }),

  logout: () => apiClient.post<{ status: string }>('/v0/user/logout'),

  profile: () => apiClient.get<{ user: UserPrincipal }>('/v0/user/profile'),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ status: string }>('/v0/user/password', {
      current_password: currentPassword,
      new_password: newPassword,
    }),

  apiKeys: () => apiClient.get<{ api_keys: UserAPIKey[] }>('/v0/user/api-keys'),

  models: () => apiClient.get<{ model_policy: ModelPolicy }>('/v0/user/models'),

  quota: () => apiClient.get<{ quota: QuotaSummary }>('/v0/user/quota'),

  usage: (limit = 50, offset = 0) =>
    apiClient.get<{ usage: UsageSummary }>(`/v0/user/usage?limit=${limit}&offset=${offset}`),

  trafficStatistics: (params: TrafficStatisticsParams = {}) => {
    const qs = trafficStatisticsQuery(params);
    return apiClient.get<{ traffic: TrafficStatistics }>(
      `/v0/user/traffic-statistics${qs ? `?${qs}` : ''}`
    );
  },
};

export const userAdminApi = {
  bootstrapAdmin: (payload: {
    username: string;
    password: string;
    email?: string;
    display_name?: string;
  }) => apiClient.post<{ user: UserPrincipal }>('/v0/management/bootstrap', payload),

  getUserManagementSettings: () =>
    apiClient.get<UserManagementSettings>('/v0/management/user-management/settings'),

  updateUserManagementSettings: (settings: Partial<UserManagementSettings>) =>
    apiClient.patch<UserManagementSettings>('/v0/management/user-management/settings', {
      ...settings,
    }),

  listUsers: (params: { status?: string; role?: string; query?: string } = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) search.set(key, value);
    });
    const qs = search.toString();
    return apiClient.get<{ users: UserPrincipal[] }>(`/v0/management/users${qs ? `?${qs}` : ''}`);
  },

  pendingUsers: () => apiClient.get<{ users: UserPrincipal[] }>('/v0/management/users/pending'),

  approveUser: (id: string, role = 'user') =>
    apiClient.post<{ user: UserPrincipal }>(`/v0/management/users/${id}/approve`, { role }),

  assignUserRole: (id: string, role: 'user' | 'admin') =>
    apiClient.patch<{ user: UserPrincipal }>(`/v0/management/users/${id}/role`, { role }),

  rejectUser: (id: string) =>
    apiClient.post<{ user: UserPrincipal }>(`/v0/management/users/${id}/reject`),

  suspendUser: (id: string) =>
    apiClient.post<{ user: UserPrincipal }>(`/v0/management/users/${id}/suspend`),

  reactivateUser: (id: string) =>
    apiClient.post<{ user: UserPrincipal }>(`/v0/management/users/${id}/reactivate`),

  deleteUser: (id: string) =>
    apiClient.post<{ status: string }>(`/v0/management/users/${id}/delete`),

  listUserKeys: (userID: string) =>
    apiClient.get<{ api_keys: UserAPIKey[] }>(`/v0/management/users/${userID}/api-keys`),

  listConfiguredKeys: (userID?: string) => {
    const qs = userID ? `?user_id=${encodeURIComponent(userID)}` : '';
    return apiClient.get<{ api_keys: ConfiguredAPIKey[] }>(
      `/v0/management/configured-api-keys${qs}`
    );
  },

  bindUserKey: (userID: string, configuredKeyFingerprint: string, name: string) =>
    apiClient.post<{ api_key: UserAPIKey }>(`/v0/management/users/${userID}/api-keys`, {
      name,
      configured_key_fingerprint: configuredKeyFingerprint,
    }),

  disableUserKey: (userID: string, keyID: string) =>
    apiClient.post<{ api_key: UserAPIKey }>(
      `/v0/management/users/${userID}/api-keys/${keyID}/disable`
    ),

  enableUserKey: (userID: string, keyID: string) =>
    apiClient.post<{ api_key: UserAPIKey }>(
      `/v0/management/users/${userID}/api-keys/${keyID}/enable`
    ),

  unbindUserKey: (userID: string, keyID: string) =>
    apiClient.delete<{ api_key: UserAPIKey }>(`/v0/management/users/${userID}/api-keys/${keyID}`),

  getUserQuotaSummary: (userID: string, signal?: AbortSignal) =>
    apiClient.get<{ quota: QuotaSummary }>(`/users/${encodeURIComponent(userID)}/quota-summary`, {
      signal,
    }),

  getUserUsage: (userID: string, limit = 20, offset = 0) =>
    apiClient.get<{ usage: UsageSummary }>(
      `/v0/management/users/${userID}/usage?limit=${limit}&offset=${offset}`
    ),

  trafficStatistics: (params: TrafficStatisticsParams = {}) => {
    const qs = trafficStatisticsQuery(params);
    return apiClient.get<{ traffic: TrafficStatistics }>(
      `/v0/management/traffic-statistics${qs ? `?${qs}` : ''}`
    );
  },

  getUserModelPolicy: (userID: string) =>
    apiClient.get<{ model_policy: ModelPolicy }>(`/v0/management/users/${userID}/model-policy`),

  setUserModelPolicy: (
    userID: string,
    policy: { allow_all: boolean; models: string[]; disabled_models: string[] }
  ) =>
    apiClient.put<{ model_policy: ModelPolicy }>(
      `/v0/management/users/${userID}/model-policy`,
      policy
    ),

  getUserQuotaPolicy: (userID: string) =>
    apiClient.get<{ quota_policy: QuotaPolicy }>(`/v0/management/users/${userID}/quota-policy`),

  setUserQuotaPolicy: (userID: string, policy: { period: string; limit_credits: number }) =>
    apiClient.put<{ quota_policy: QuotaPolicy }>(
      `/v0/management/users/${userID}/quota-policy`,
      policy
    ),

  listPricingRules: () =>
    apiClient.get<{ pricing_rules: PricingRule[] }>('/v0/management/pricing-rules'),

  setPricingRule: (rule: Partial<PricingRule> & { model: string }) =>
    apiClient.put<{ pricing_rule: PricingRule }>('/v0/management/pricing-rules', rule),

  deletePricingRule: (model: string) =>
    apiClient.delete<{ status: string }>(
      `/v0/management/pricing-rules?model=${encodeURIComponent(model)}`
    ),
};

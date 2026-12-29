/**
 * 认证相关类型定义
 * 基于原项目 src/modules/login.js 和 src/core/connection.js
 */

// 登录凭据
export interface LoginCredentials {
  apiBase: string;
  managementKey: string;
  rememberPassword?: boolean;
}

export interface UserRegistrationRequest {
  username: string;
  email: string;
  password: string;
  display_name?: string;
}

export interface UserPrincipal {
  id: string;
  username: string;
  email: string;
  display_name?: string;
  status: string;
  role: string;
}

export interface UserSession {
  token?: string;
  expires_at?: string;
  can_view_upstream_quota?: boolean;
  user: UserPrincipal;
}

// 认证状态
export interface AuthState {
  isAuthenticated: boolean;
  apiBase: string;
  managementKey: string;
  rememberPassword: boolean;
  serverVersion: string | null;
  serverBuildDate: string | null;
  supportsPlugin: boolean;
  user?: UserPrincipal;
  authMode?: 'management' | 'user';
  userCanViewQuota: boolean | null;
}

// 连接状态
export type ConnectionStatus = 'connected' | 'disconnected' | 'connecting' | 'error';

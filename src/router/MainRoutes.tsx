import { memo, useMemo } from 'react';
import { Navigate, useRoutes, type Location } from 'react-router-dom';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ProvidersWorkbenchPage } from '@/features/providers/ProvidersWorkbenchPage';
import { AuthFilesPage } from '@/features/authFiles/AuthFilesPage';
import { AuthFilesOAuthExcludedEditPage } from '@/pages/AuthFilesOAuthExcludedEditPage';
import { AuthFilesOAuthModelAliasEditPage } from '@/pages/AuthFilesOAuthModelAliasEditPage';
import { OAuthPage } from '@/features/oauth/OAuthPage';
import { QuotaPage } from '@/features/quota/QuotaPage';
import { RoutingPage } from '@/features/routing/RoutingPage';
import { PluginResourcePage } from '@/features/plugins/PluginResourcePage';
import { PluginsPage } from '@/features/plugins/PluginsPage';
import { PLUGINS_STORE_PATH } from '@/features/plugins/pluginsView';
import { ConfigPage } from '@/features/config/ConfigPage';
import { ExtendedConfigPage } from '@/features/config/ExtendedConfigPage';
import { LogsPage } from '@/features/logs/LogsPage';
import { SystemPage } from '@/pages/SystemPage';
import { UserManagementPage } from '@/pages/UserManagementPage';
import { TrafficStatisticsPage } from '@/pages/TrafficStatisticsPage';
import { UserDashboardPage } from '@/pages/UserDashboardPage';
import { useAuthStore } from '@/stores';

const createUserRoutes = (canViewQuota: boolean) => [
  { path: '/', element: <UserDashboardPage /> },
  { path: '/dashboard', element: <UserDashboardPage /> },
  { path: '/user-dashboard', element: <UserDashboardPage /> },
  // Ordinary users view the provider-level total quota page. The page itself
  // keeps quota actions read-only for user sessions.
  ...(canViewQuota ? [{ path: '/quota', element: <QuotaPage /> }] : []),
  { path: '/traffic-statistics', element: <TrafficStatisticsPage /> },
  { path: '*', element: <Navigate to="/user-dashboard" replace /> },
];

const createMainRoutes = (supportsPlugin: boolean) => [
  { path: '/', element: <DashboardPage /> },
  { path: '/dashboard', element: <DashboardPage /> },
  { path: '/settings', element: <Navigate to="/config" replace /> },
  { path: '/api-keys', element: <Navigate to="/config" replace /> },
  { path: '/quick-start', element: <ExtendedConfigPage /> },
  { path: '/quick-start/*', element: <Navigate to="/quick-start" replace /> },
  { path: '/ai-providers', element: <ProvidersWorkbenchPage /> },
  { path: '/ai-providers/*', element: <Navigate to="/ai-providers" replace /> },
  { path: '/auth-files', element: <AuthFilesPage /> },
  { path: '/auth-files/oauth-excluded', element: <AuthFilesOAuthExcludedEditPage /> },
  { path: '/auth-files/oauth-model-alias', element: <AuthFilesOAuthModelAliasEditPage /> },
  { path: '/oauth', element: <OAuthPage /> },
  { path: '/routing', element: <RoutingPage /> },
  { path: '/quota', element: <QuotaPage /> },
  ...(supportsPlugin
    ? [
        { path: '/plugin-pages/:pluginId/:menuIndex', element: <PluginResourcePage /> },
        { path: '/plugins', element: <PluginsPage /> },
        // The store is now the Store view of the plugins page; keep old links working.
        { path: '/plugin-store', element: <Navigate to={PLUGINS_STORE_PATH} replace /> },
        { path: '/plugins/*', element: <Navigate to="/plugins" replace /> },
      ]
    : [
        { path: '/plugin-pages/*', element: <Navigate to="/" replace /> },
        { path: '/plugins/*', element: <Navigate to="/" replace /> },
        { path: '/plugin-store', element: <Navigate to="/" replace /> },
      ]),
  { path: '/config', element: <ConfigPage /> },
  { path: '/logs', element: <LogsPage /> },
  { path: '/system', element: <SystemPage /> },
  { path: '/user-management', element: <UserManagementPage /> },
  { path: '/traffic-statistics', element: <TrafficStatisticsPage /> },
  { path: '/user-dashboard', element: <UserDashboardPage /> },
  { path: '*', element: <Navigate to="/" replace /> },
];

export const MainRoutes = memo(function MainRoutes({ location }: { location?: Location }) {
  const supportsPlugin = useAuthStore((state) => state.supportsPlugin);
  const authMode = useAuthStore((state) => state.authMode);
  const currentUser = useAuthStore((state) => state.user);
  const canViewQuota = useAuthStore((state) => state.userCanViewQuota !== false);
  const userOnly = authMode === 'user' && currentUser?.role !== 'admin';
  const routes = useMemo(
    () => (userOnly ? createUserRoutes(canViewQuota) : createMainRoutes(supportsPlugin)),
    [canViewQuota, supportsPlugin, userOnly]
  );
  return useRoutes(routes, location);
});

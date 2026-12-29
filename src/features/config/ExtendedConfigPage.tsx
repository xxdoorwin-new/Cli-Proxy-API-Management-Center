import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useConfigStore, useNotificationStore } from '@/stores';
import { configFileApi } from '@/services/api/configFile';
import { apiClient } from '@/services/api/client';
import { parseConfigDocument, splitConfigStream } from '@/services/api/configYaml';
import { SectionCard } from './components/SectionCard';
import { SettingList, ToggleSetting, TextSetting, SelectSetting } from './components/fields/FieldPrimitives';
import styles from './ConfigPage.module.scss';

type Values = {
  registrationEnabled: boolean;
  allowUserViewTotalRemaining: boolean;
  sessionTtl: string;
  missingUsageCredits: string;
  responseCompressionEnabled: boolean;
  responseCompressionMinBytes: string;
  shutdownTimeout: string;
  codexWebSearchEnabled: boolean;
  codexWebSearchTtl: string;
  codexWebSearchLimit: string;
  codexCompressionEnabled: boolean;
  codexCompressionMinBytes: string;
  codexWebsocketCompression: boolean;
  claudeCompressionEnabled: boolean;
  claudeToolSearch: boolean;
};

const initialValues: Values = {
  registrationEnabled: false,
  allowUserViewTotalRemaining: true,
  sessionTtl: '24h',
  missingUsageCredits: '1',
  responseCompressionEnabled: true,
  responseCompressionMinBytes: '1024',
  shutdownTimeout: '0',
  codexWebSearchEnabled: false,
  codexWebSearchTtl: '24h',
  codexWebSearchLimit: '1024',
  codexCompressionEnabled: false,
  codexCompressionMinBytes: '1024',
  codexWebsocketCompression: true,
  claudeCompressionEnabled: false,
  claudeToolSearch: false,
};

const paths = {
  registrationEnabled: ['user-management', 'registration', 'enabled'],
  allowUserViewTotalRemaining: ['user-management', 'quota', 'allow-user-view-total-remaining'],
  sessionTtl: ['user-management', 'sessions', 'ttl'],
  missingUsageCredits: ['user-management', 'quota', 'missing-usage-credits'],
  responseCompressionEnabled: ['server', 'response-compression', 'enabled'],
  responseCompressionMinBytes: ['server', 'response-compression', 'min-bytes'],
  shutdownTimeout: ['server', 'shutdown-timeout'],
  codexWebSearchEnabled: ['client', 'codex', 'web-search-result-cache', 'enabled'],
  codexWebSearchTtl: ['client', 'codex', 'web-search-result-cache', 'ttl'],
  codexWebSearchLimit: ['client', 'codex', 'web-search-result-cache', 'limit'],
  codexCompressionEnabled: ['upstream', 'codex', 'upstream-request-compression'],
  codexCompressionMinBytes: ['upstream', 'codex', 'upstream-request-compression-min-bytes'],
  codexWebsocketCompression: ['upstream', 'codex', 'websocket-compression'],
  claudeCompressionEnabled: ['upstream', 'claude', 'upstream-request-compression'],
  claudeToolSearch: ['upstream', 'claude', 'tool-search'],
} as const;

const numericFields = new Set<keyof Values>([
  'missingUsageCredits', 'responseCompressionMinBytes', 'shutdownTimeout',
  'codexWebSearchLimit', 'codexCompressionMinBytes',
]);

function readValues(yaml: string): Values {
  const doc = parseConfigDocument(splitConfigStream(yaml).first);
  const next = { ...initialValues };
  (Object.keys(paths) as Array<keyof Values>).forEach((key) => {
    const value = doc.getIn(paths[key]);
    if (typeof value === 'boolean') next[key] = value as never;
    else if (value !== null && value !== undefined) next[key] = String(value) as never;
  });
  return next;
}

function numericValue(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function ExtendedConfigPage() {
  const { t } = useTranslation();
  const showNotification = useNotificationStore((state) => state.showNotification);
  const [values, setValues] = useState<Values>(initialValues);
  const [baseline, setBaseline] = useState<Values>(initialValues);
  const [snapshot, setSnapshot] = useState<{ yaml: string; etag: string | null; encoding: 'utf-16le' | 'utf-16be' | 'utf-8' } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const nextSnapshot = await configFileApi.fetchConfigYamlSnapshot();
      const nextValues = readValues(nextSnapshot.yaml);
      setSnapshot(nextSnapshot);
      setValues(nextValues);
      setBaseline(nextValues);
    } catch (error) {
      showNotification(t('extended_config.load_failed', { message: error instanceof Error ? error.message : String(error) }), 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification, t]);

  useEffect(() => { void load(); }, [load]);

  const update = <K extends keyof Values>(key: K, value: Values[K]) => setValues((current) => ({ ...current, [key]: value }));
  const dirty = useMemo(() => (Object.keys(values) as Array<keyof Values>).some((key) => values[key] !== baseline[key]), [baseline, values]);

  const save = async () => {
    if (!snapshot || !dirty) return;
    for (const key of numericFields) {
      if (numericValue(String(values[key])) === null) {
        showNotification(t('extended_config.invalid_number'), 'error');
        return;
      }
    }
    if (!/^\d+(?:\.\d+)?(?:ms|s|m|h|d)$/.test(values.sessionTtl.trim())) {
      showNotification(t('extended_config.invalid_duration'), 'error');
      return;
    }
    setSaving(true);
    try {
      const latest = await configFileApi.fetchConfigYamlSnapshot();
      if (latest.etag !== snapshot.etag) throw new Error(t('extended_config.conflict'));
      const patch: Record<string, unknown> = {};
      (Object.keys(paths) as Array<keyof Values>).forEach((key) => {
        if (values[key] === baseline[key]) return;
        const parts = [...paths[key]];
        const leaf = parts.pop() as string;
        let parent = patch;
        for (const part of parts) parent = (parent[part] ??= {}) as Record<string, unknown>;
        parent[leaf] = numericFields.has(key) ? numericValue(String(values[key])) : values[key];
      });
      await apiClient.patch('/config', patch, {
        headers: latest.etag ? { 'If-Match': latest.etag } : undefined,
      });
      const nextSnapshot = await configFileApi.fetchConfigYamlSnapshot();
      const nextValues = readValues(nextSnapshot.yaml);
      setSnapshot(nextSnapshot);
      setValues(nextValues);
      setBaseline(nextValues);
      await useConfigStore.getState().fetchConfig(true);
      showNotification(t('extended_config.save_success'), 'success');
    } catch (error) {
      showNotification(t('extended_config.save_failed', { message: error instanceof Error ? error.message : String(error) }), 'error');
    } finally {
      setSaving(false);
    }
  };

  const field = (id: string, label: string, description: string) => ({ fieldId: id, label, description, keepDescriptionVisible: true });
  const number = (key: keyof Values, id: string, label: string, description: string) => (
    <TextSetting {...field(id, label, description)} type="number" min={0} value={String(values[key])} onChange={(value) => update(key, value as Values[typeof key])} />
  );
  const toggle = (key: keyof Values, id: string, label: string, description: string) => (
    <ToggleSetting {...field(id, label, description)} checked={Boolean(values[key])} onChange={(value) => update(key, value as never)} />
  );

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div>
          <h1>{t('extended_config.title')}</h1>
          <p>{t('extended_config.description')}</p>
        </div>
        <Button type="button" onClick={() => void load()} disabled={loading || saving}>{t('common.refresh')}</Button>
      </div>
      {loading ? <p>{t('extended_config.loading')}</p> : (
        <>
          <SectionCard indexLabel="01" title={t('extended_config.sections.user')} description={t('extended_config.sections.user_description')} keepDescriptionVisible>
            <SettingList>
              {toggle('registrationEnabled', 'extended-registration', t('extended_config.registration_enabled'), t('extended_config.registration_enabled_hint'))}
              {toggle(
                'allowUserViewTotalRemaining',
                'extended-upstream-quota-visibility',
                t('userManagement.upstreamQuotaVisibilityLabel'),
                t('userManagement.upstreamQuotaVisibilityDescription')
              )}
              <SelectSetting {...field('extended-session-ttl', t('extended_config.session_ttl'), t('extended_config.session_ttl_hint'))} value={values.sessionTtl} options={['1h', '6h', '12h', '24h', '72h', '168h'].map((value) => ({ value, label: value }))} onChange={(value) => update('sessionTtl', value)} />
              {number('missingUsageCredits', 'extended-missing-credits', t('extended_config.missing_usage_credits'), t('extended_config.missing_usage_credits_hint'))}
            </SettingList>
          </SectionCard>
          <SectionCard indexLabel="02" title={t('extended_config.sections.server')} description={t('extended_config.sections.server_description')} keepDescriptionVisible>
            <SettingList>
              {toggle('responseCompressionEnabled', 'extended-response-compression', t('extended_config.response_compression'), t('extended_config.response_compression_hint'))}
              {number('responseCompressionMinBytes', 'extended-response-compression-min', t('extended_config.response_compression_min'), t('extended_config.response_compression_min_hint'))}
              {number('shutdownTimeout', 'extended-shutdown-timeout', t('extended_config.shutdown_timeout'), t('extended_config.shutdown_timeout_hint'))}
            </SettingList>
          </SectionCard>
          <SectionCard indexLabel="03" title={t('extended_config.sections.codex')} description={t('extended_config.sections.codex_description')} keepDescriptionVisible>
            <SettingList>
              {toggle('codexWebSearchEnabled', 'extended-codex-web-search', t('extended_config.codex_web_search'), t('extended_config.codex_web_search_hint'))}
              <SelectSetting {...field('extended-codex-web-search-ttl', t('extended_config.codex_web_search_ttl'), t('extended_config.codex_web_search_ttl_hint'))} value={values.codexWebSearchTtl} options={['1h', '6h', '24h', '72h', '168h'].map((value) => ({ value, label: value }))} onChange={(value) => update('codexWebSearchTtl', value)} />
              {number('codexWebSearchLimit', 'extended-codex-web-search-limit', t('extended_config.codex_web_search_limit'), t('extended_config.codex_web_search_limit_hint'))}
              {toggle('codexCompressionEnabled', 'extended-codex-compression', t('extended_config.codex_compression'), t('extended_config.codex_compression_hint'))}
              {number('codexCompressionMinBytes', 'extended-codex-compression-min', t('extended_config.codex_compression_min'), t('extended_config.codex_compression_min_hint'))}
              {toggle('codexWebsocketCompression', 'extended-codex-websocket', t('extended_config.codex_websocket'), t('extended_config.codex_websocket_hint'))}
            </SettingList>
          </SectionCard>
          <SectionCard indexLabel="04" title={t('extended_config.sections.claude')} description={t('extended_config.sections.claude_description')} keepDescriptionVisible>
            <SettingList>
              {toggle('claudeCompressionEnabled', 'extended-claude-compression', t('extended_config.claude_compression'), t('extended_config.claude_compression_hint'))}
              {toggle('claudeToolSearch', 'extended-claude-tool-search', t('extended_config.claude_tool_search'), t('extended_config.claude_tool_search_hint'))}
            </SettingList>
          </SectionCard>
          {dirty ? <div className={styles.toolbar}><span>{t('extended_config.unsaved')}</span><Button type="button" onClick={() => { setValues(baseline); }} disabled={saving}>{t('common.cancel')}</Button><Button type="button" onClick={() => void save()} disabled={saving}>{saving ? t('extended_config.saving') : t('common.save')}</Button></div> : null}
        </>
      )}
    </div>
  );
}

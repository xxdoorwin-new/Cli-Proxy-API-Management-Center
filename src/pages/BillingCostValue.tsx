import { useTranslation } from 'react-i18next';
import type { BillingCost } from '@/services/api';
import styles from './UserDashboardPage.module.scss';

export function BillingCostValue({ cost, prominent }: { cost?: BillingCost; prominent?: boolean }) {
  const { t, i18n } = useTranslation();
  const usd = cost?.usd;
  const formatter = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 6,
  });
  const amount = usd != null && usd > 0 && usd < 0.000001
    ? `< ${formatter.format(0.000001)}`
    : usd == null ? '—' : formatter.format(usd);
  return (
    <>
      <div className={prominent ? styles.value : undefined}>{amount}</div>
      {cost && cost.unpriced_requests > 0 ? (
        <div className={styles.muted}>{t('userManagement.billingIncomplete')}</div>
      ) : null}
    </>
  );
}

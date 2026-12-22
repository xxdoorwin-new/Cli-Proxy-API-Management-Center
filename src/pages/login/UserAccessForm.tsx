import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './LoginForm.module.scss';

interface UserAccessFormProps {
  registration: boolean;
  loading: boolean;
  error: string;
  onSubmit: (payload: { identity: string; password: string; username?: string; email?: string }) => void;
}

export function UserAccessForm({ registration, loading, error, onSubmit }: UserAccessFormProps) {
  const { t } = useTranslation();
  const [identity, setIdentity] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({ identity, password, username, email });
  };
  const label = (key: string, fallback: string) => t(key, { defaultValue: fallback });
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {registration ? (
        <>
          <label className={styles.label}>{label('login.username_label', '用户名')}
            <input className={styles.input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
          <label className={styles.label}>{label('login.email_label', '邮箱')}
            <input className={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
        </>
      ) : (
        <label className={styles.label}>{label('login.identity_label', '用户名或邮箱')}
          <input className={styles.input} value={identity} onChange={(e) => setIdentity(e.target.value)} autoComplete="username" required />
        </label>
      )}
      <label className={styles.label}>{label('login.password_label', '密码')}
        <input className={styles.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={registration ? 'new-password' : 'current-password'} required />
      </label>
      <div className={styles.actions}>
        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? label('login.submitting', '提交中…') : registration ? label('login.register_button', '注册') : label('login.user_login_button', '普通用户登录')}
        </button>
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
      </div>
    </form>
  );
}

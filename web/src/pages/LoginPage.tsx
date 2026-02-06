import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { MessageCircle } from 'lucide-react';

const DEV_USERS = [
  { email: 'alice@msg.dev', displayName: 'Alice Nguyen' },
  { email: 'bob@msg.dev', displayName: 'Bob Tran' },
  { email: 'charlie@msg.dev', displayName: 'Charlie Le' },
];

export function LoginPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const setAuth = useAuthStore((s) => s.setAuth);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/chat', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleGoogleLogin = () => {
    window.location.href = '/api/auth/google';
  };

  const handleDevLogin = async (email: string, displayName: string) => {
    setLoading(email);
    setError(null);
    try {
      const res = await fetch('/api/auth/dev-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, displayName }),
      });

      if (!res.ok) {
        throw new Error('Login failed');
      }

      const data = await res.json();
      setAuth(data.user, data.tokens.accessToken, data.tokens.refreshToken);
      navigate('/chat', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logoContainer}>
          <div style={styles.logoCircle}>
            <MessageCircle size={40} color="#fff" />
          </div>
          <h1 style={styles.title}>MSG</h1>
          <p style={styles.subtitle}>Internal Messaging Platform</p>
        </div>

        <p style={styles.description}>
          Ung dung nhan tin noi bo voi kha nang dong bo tin nhan
          giua cac thiet bi. Dang nhap de bat dau.
        </p>

        <button style={styles.googleButton} onClick={handleGoogleLogin}>
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span style={styles.googleText}>Sign in with Google</span>
        </button>

        {/* Dev login section */}
        <div style={styles.divider}>
          <span style={styles.dividerText}>or use dev accounts</span>
        </div>

        <div style={styles.devButtons}>
          {DEV_USERS.map((u) => (
            <button
              key={u.email}
              style={{
                ...styles.devButton,
                opacity: loading === u.email ? 0.6 : 1,
              }}
              onClick={() => handleDevLogin(u.email, u.displayName)}
              disabled={!!loading}
            >
              <div style={styles.devAvatar}>
                {u.displayName.charAt(0)}
              </div>
              <div style={styles.devInfo}>
                <span style={styles.devName}>{u.displayName}</span>
                <span style={styles.devEmail}>{u.email}</span>
              </div>
              {loading === u.email && <span style={styles.devLoading}>...</span>}
            </button>
          ))}
        </div>

        {error && <p style={styles.error}>{error}</p>}

        <p style={styles.footer}>
          Dev accounts are for testing only
        </p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '20px',
  },
  card: {
    background: '#fff',
    borderRadius: '20px',
    padding: '48px 40px',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
    textAlign: 'center' as const,
  },
  logoContainer: {
    marginBottom: '32px',
  },
  logoCircle: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
  },
  title: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#1a1a2e',
    margin: '0 0 4px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#6b7280',
    margin: 0,
  },
  description: {
    fontSize: '14px',
    lineHeight: '1.6',
    color: '#6b7280',
    marginBottom: '32px',
  },
  googleButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    width: '100%',
    padding: '14px 24px',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    background: '#fff',
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontSize: '15px',
    fontWeight: 500,
  },
  googleText: {
    color: '#374151',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    margin: '24px 0 16px',
    gap: '12px',
  },
  dividerText: {
    flex: 1,
    fontSize: '12px',
    color: '#9ca3af',
    position: 'relative' as const,
  },
  devButtons: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  devButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    padding: '10px 16px',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    background: '#fafbfc',
    cursor: 'pointer',
    transition: 'all 0.15s',
    textAlign: 'left' as const,
  },
  devAvatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '15px',
    fontWeight: 600,
    flexShrink: 0,
  },
  devInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
  },
  devName: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#1a1a2e',
  },
  devEmail: {
    fontSize: '12px',
    color: '#9ca3af',
  },
  devLoading: {
    color: '#667eea',
    fontWeight: 600,
  },
  error: {
    marginTop: '12px',
    fontSize: '13px',
    color: '#ef4444',
  },
  footer: {
    marginTop: '24px',
    fontSize: '12px',
    color: '#9ca3af',
  },
};

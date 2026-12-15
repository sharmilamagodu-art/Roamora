import { useState, type ComponentType, type ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, LogIn, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { isAuthorizedAdminEmail } from '../config/adminConfig';
import { useStore } from '../context/StoreContext';

interface AdminRouteGuardProps {
  children: ReactNode;
  onNavigateHome?: () => void;
}

/**
 * Protective route guard that verifies the authenticated Firebase user's email
 * against ADMIN_EMAIL_WHITELIST before mounting AdminPage.
 */
export function AdminRouteGuard({ children, onNavigateHome }: AdminRouteGuardProps) {
  const { user, authReady, isDemoLocalMode, signInGoogle, signOutUser } = useStore();
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. Confirm this domain is listed under Firebase Auth Authorized domains.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center pt-28 pb-20 px-5">
        <div className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
          Verifying administrator access…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[78vh] pt-28 pb-20 px-5 sm:px-8 max-w-2xl mx-auto">
        {isDemoLocalMode && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-400/30 text-amber-900 dark:text-amber-100 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Demo local mode: changes saved in this browser only</span>
          </div>
        )}

        <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 shadow-sm p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#153C35] text-[#F7F5EF] flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D98254]">
              ROAMORA Operations
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
              Admin Console Sign-In
            </h1>
            <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 max-w-md mx-auto">
              Sign in with Google using a whitelisted administrator account to access bookings,
              payment verification, departure seats, coupons, and reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#153C35] text-[#F7F5EF] text-sm font-semibold hover:bg-[#1B4C43] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{authLoading ? 'Opening Google Sign-In…' : 'Sign in with Google'}</span>
            </button>
            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-[#153C35]/20 dark:border-white/20 text-sm font-medium hover:bg-[#F7F5EF] dark:hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </button>
            )}
          </div>

          {authError && (
            <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 rounded-lg px-3.5 py-2.5">
              {authError}
            </p>
          )}

          <p className="pt-4 border-t border-[#153C35]/10 dark:border-white/10 text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
            Admin whitelist is managed in{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10 text-[#153C35] dark:text-[#D8C7A7]">
              src/config/adminConfig.ts
            </code>
            .
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthorizedAdminEmail(user.email)) {
    return (
      <div className="min-h-[78vh] pt-28 pb-20 px-5 sm:px-8 max-w-2xl mx-auto">
        <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-rose-300/60 dark:border-rose-400/30 shadow-sm p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-semibold text-rose-800 dark:text-rose-200">
              Access denied
            </h1>
            <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80 max-w-md mx-auto">
              You are signed in as{' '}
              <span className="font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                {user.email}
              </span>
              , which is not in the ROAMORA admin whitelist. Only authorized administrator accounts
              can open this page.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => signOutUser()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#153C35] text-[#F7F5EF] text-sm font-semibold hover:bg-[#1B4C43] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out &amp; switch account
            </button>
            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#153C35]/20 dark:border-white/20 text-sm font-medium hover:bg-[#F7F5EF] dark:hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </button>
            )}
          </div>
          <p className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55 pt-3 border-t border-[#153C35]/10 dark:border-white/10">
            To authorize this email, add it to{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10">
              ADMIN_EMAIL_WHITELIST
            </code>{' '}
            in{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10">
              src/config/adminConfig.ts
            </code>{' '}
            and add the same email in{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10">
              firestore.rules
            </code>
            .
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * Higher-order component variant to wrap any admin-only page component.
 */
export function withAdminGuard<P extends object>(
  WrappedComponent: ComponentType<P>,
  onNavigateHome?: () => void,
) {
  return function GuardedAdminComponent(props: P) {
    return (
      <AdminRouteGuard onNavigateHome={onNavigateHome}>
        <WrappedComponent {...props} />
      </AdminRouteGuard>
    );
  };
}

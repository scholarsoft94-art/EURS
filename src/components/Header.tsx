import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Menu, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onOpenProfile: () => void;
  savedCount: number;
  applicationCount: number;
  strings: TranslationStrings;
}

export function Header({
  activeView,
  onNavigate,
  user,
  authReady,
  onSignIn,
  onOpenProfile,
  savedCount,
  applicationCount,
  strings,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'jobs', label: strings.navJobs },
    { id: 'companies', label: strings.navCompanies },
    { id: 'mobility', label: strings.navMobility },
    { id: 'applications', label: strings.navApplications },
    { id: 'post', label: strings.navPostJob },
  ];

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const userInitial = (user?.displayName || user?.email || 'U').slice(0, 1).toUpperCase();
  const shortName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E4E7EC]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="font-display text-xl font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 rounded"
        >
          EURS
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            const trackerTotal = item.id === 'applications' ? savedCount + applicationCount : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded ${
                  isActive ? 'text-[#111827]' : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                <span>{item.label}</span>
                {trackerTotal > 0 && (
                  <span className="ml-1.5 font-mono text-xs text-[#6B7280] tabular-nums">
                    {trackerTotal}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#1D4ED8] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {!authReady ? (
            <div className="w-20 h-9 rounded-lg bg-[#F2F4F7]" aria-hidden="true" />
          ) : user ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="hidden sm:inline-flex items-center gap-2.5 px-3 py-1.5 text-sm font-medium text-[#111827] border border-[#E4E7EC] hover:border-[#D1D5DB] hover:bg-[#F8F9FB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <span className="w-6 h-6 rounded-md bg-[#111827] text-white text-xs font-display font-semibold flex items-center justify-center shrink-0">
                {userInitial}
              </span>
              <span className="truncate max-w-[120px]">{shortName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              {strings.signIn}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#4B5563] hover:text-[#111827] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4E7EC] bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#4B5563] hover:bg-[#F2F4F7] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E4E7EC]">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenProfile();
                }}
                className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F2F4F7] rounded-lg cursor-pointer"
              >
                Profile & Account ({user.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignIn();
                }}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Sign In with Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

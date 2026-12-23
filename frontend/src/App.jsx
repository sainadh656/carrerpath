import { useEffect, useState } from 'react';
import {
  Home,
  MapPin,
  Target,
  Briefcase,
  User,
  ShieldCheck,
  Sun,
  Moon,
  X,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import Dashboard from './components/Dashboard.jsx';
import CareerPaths from './components/CareerPaths.jsx';
import Roadmap from './components/Roadmap.jsx';
import Jobs from './components/Jobs.jsx';
import Profile from './components/Profile.jsx';
import Onboarding from './components/Onboarding.jsx';
import AuthModal from './components/AuthModal.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import { getAuthToken, getUserProfile } from './api/client.js';

const BASE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'paths', label: 'Career Paths', icon: MapPin },
  { id: 'roadmap', label: 'Roadmap', icon: Target },
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedCareerPath, setSelectedCareerPath] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [userPreferences, setUserPreferences] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [authModalMode, setAuthModalMode] = useState(null);

  const token = getAuthToken();
  const role = String(currentUser?.role || '').trim().toLowerCase();
  const isAdmin =
    Boolean(token) &&
    (role === 'admin' || currentUser?.username?.toLowerCase() === 'admin');
  const isOperator =
    Boolean(token) &&
    (role === 'paths_operator' ||
      role === 'pathsoperator' ||
      role === 'jobs_operator' ||
      role === 'jobsoperator');
  const canOpenConsole = isAdmin || isOperator;

  const navItems = canOpenConsole
    ? [
        ...BASE_NAV_ITEMS,
        { id: 'admin', label: isAdmin ? 'Admin' : 'Manage', icon: ShieldCheck },
      ]
    : BASE_NAV_ITEMS;

  useEffect(() => {
    if (!getAuthToken()) return;
    const controller = new AbortController();

    getUserProfile(controller.signal)
      .then((userData) => setCurrentUser(userData))
      .catch(() => setCurrentUser(null));

    return () => controller.abort();
  }, []);

  if (showOnboarding) {
    return (
      <Onboarding
        onComplete={(prefs) => {
          setUserPreferences(prefs);
          setShowOnboarding(false);
          setActiveTab('roadmap');
        }}
      />
    );
  }

  const renderPage = () => {
    switch (activeTab) {
      case 'paths':
        return (
          <CareerPaths
            darkMode={darkMode}
            onOpenRoadmap={(path) => {
              setSelectedCareerPath(path ?? null);
              setActiveTab('roadmap');
            }}
          />
        );
      case 'roadmap':
        return (
          <Roadmap
            preferences={userPreferences}
            selectedCareer={selectedCareerPath}
          />
        );
      case 'jobs':
        return (
          <Jobs
            currentUser={currentUser}
            onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
            onProfileUpdated={(updated) => setCurrentUser(updated)}
          />
        );
      case 'profile':
        return (
          <Profile
            currentUser={currentUser}
            onAuthChange={(user) => {
              setCurrentUser(user);
              if (!user && activeTab === 'admin') {
                setActiveTab('dashboard');
              }
            }}
            onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
            onRetakeOnboarding={() => setShowOnboarding(true)}
          />
        );
      case 'admin':
        return <AdminPanel currentUser={currentUser} token={token} />;
      case 'dashboard':
      default:
        return (
          <Dashboard
            onNavigate={setActiveTab}
            onStartOnboarding={() => setShowOnboarding(true)}
          />
        );
    }
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <aside
          className={`hidden lg:fixed lg:inset-y-0 lg:flex lg:flex-col transition-all duration-200 ${
            sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'
          }`}
        >
          <div
            className={`flex grow flex-col gap-y-5 overflow-y-auto bg-[var(--sidebar)] border-r border-[var(--sidebar-border)] pb-4 transition-all duration-200 ${
              sidebarCollapsed ? 'px-3 items-center' : 'px-6'
            }`}
          >
            <div
              className={`flex h-16 shrink-0 items-center ${
                sidebarCollapsed ? 'justify-center w-full' : 'justify-between gap-2'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white shrink-0">
                  <Target className="w-6 h-6" />
                </div>
                {!sidebarCollapsed && (
                  <div className="truncate">
                    <h2 className="text-[var(--sidebar-foreground)] truncate">
                      CareerPath
                    </h2>
                    <p className="text-xs text-[var(--muted-foreground)] truncate">
                      Your Journey Starts Here
                    </p>
                  </div>
                )}
              </div>

              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  className="p-2 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--sidebar-accent)] transition-colors shrink-0"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose className="w-5 h-5" />
                </button>
              )}
            </div>

            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                className="p-2 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--sidebar-accent)] transition-colors"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <PanelLeftOpen className="w-5 h-5" />
              </button>
            )}

            <nav className="flex flex-1 flex-col w-full">
              <ul className="flex flex-1 flex-col gap-y-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        aria-label={item.label}
                        className={`group flex items-center rounded-xl p-3 w-full transition-all duration-200 ${
                          sidebarCollapsed ? 'justify-center' : 'gap-x-3'
                        } ${
                          active
                            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                            : 'text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]'
                        }`}
                      >
                        <Icon className="h-6 w-6 shrink-0" />
                        {!sidebarCollapsed && <span>{item.label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-auto pt-4 border-t border-[var(--sidebar-border)]">
                <button
                  type="button"
                  onClick={() => setDarkMode((prev) => !prev)}
                  title={
                    sidebarCollapsed
                      ? darkMode
                        ? 'Light Mode'
                        : 'Dark Mode'
                      : undefined
                  }
                  aria-label={darkMode ? 'Light Mode' : 'Dark Mode'}
                  className={`flex items-center w-full p-3 rounded-xl hover:bg-[var(--sidebar-accent)] transition-colors text-[var(--sidebar-foreground)] ${
                    sidebarCollapsed ? 'justify-center' : 'gap-3'
                  }`}
                >
                  {darkMode ? (
                    <Sun className="w-5 h-5 shrink-0" />
                  ) : (
                    <Moon className="w-5 h-5 shrink-0" />
                  )}
                  {!sidebarCollapsed && (
                    <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                  )}
                </button>
              </div>
            </nav>
          </div>
        </aside>

        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 w-72 bg-[var(--sidebar)] border-r border-[var(--sidebar-border)] z-50">
              <div className="flex flex-col h-full px-6 py-4">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white">
                      <Target className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-[var(--sidebar-foreground)]">
                        CareerPath
                      </h2>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Your Journey Starts Here
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 hover:bg-[var(--sidebar-accent)] rounded-lg"
                    aria-label="Close menu"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <nav className="flex-1">
                  <ul className="space-y-2">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab(item.id);
                              setMobileMenuOpen(false);
                            }}
                            className={`group flex gap-x-3 rounded-xl p-3 w-full transition-all duration-200 ${
                              active
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                                : 'text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]'
                            }`}
                          >
                            <Icon className="h-6 w-6 shrink-0" />
                            <span>{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <div className="pt-4 border-t border-[var(--sidebar-border)]">
                  <button
                    type="button"
                    onClick={() => setDarkMode((prev) => !prev)}
                    className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-[var(--sidebar-accent)] transition-colors text-[var(--sidebar-foreground)]"
                  >
                    {darkMode ? (
                      <Sun className="w-5 h-5" />
                    ) : (
                      <Moon className="w-5 h-5" />
                    )}
                    <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        <div
          className={`transition-all duration-200 ${
            sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
          }`}
        >
          <div className="lg:hidden sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-[var(--border)] bg-[var(--background)] px-4 shadow-sm">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 hover:bg-[var(--accent)] rounded-lg"
              aria-label="Open menu"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="flex items-center gap-3 flex-1">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white">
                <Target className="w-5 h-5" />
              </div>
              <h2>CareerPath</h2>
            </div>
          </div>

          <main className="pb-20 lg:pb-8">{renderPage()}</main>
        </div>

        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[var(--card)] border-t border-[var(--border)] z-40">
          <div
            className={`grid ${
              navItems.length === 6 ? 'grid-cols-6' : 'grid-cols-5'
            } gap-1 p-2`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg transition-all duration-200 ${
                    active
                      ? 'text-[var(--primary)] bg-blue-50 dark:bg-blue-950/40'
                      : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {authModalMode && (
          <AuthModal
            initialMode={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onSuccess={(result) => {
              const loggedInUser = result?.user || null;
              const nextRole = String(loggedInUser?.role || '').toLowerCase();
              setCurrentUser(loggedInUser);
              setAuthModalMode(null);
              if (
                nextRole === 'admin' ||
                loggedInUser?.username?.toLowerCase() === 'admin' ||
                nextRole === 'paths_operator' ||
                nextRole === 'pathsoperator' ||
                nextRole === 'jobs_operator' ||
                nextRole === 'jobsoperator'
              ) {
                setActiveTab('admin');
              }
            }}
          />
        )}
      </div>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Bell,
  BookOpen,
  Compass,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  ShieldCheck,
  Target,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function PublicLayout() {
  const { user, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { to: '/paths', label: 'Paths' },
    { to: '/courses', label: 'Courses' },
    { to: '/youtube-hub', label: 'Video Hub' },
    { to: '/labs', label: 'Labs' },
    { to: '/exams', label: 'Exams' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#101010] text-[#F2EBDD]">
      {/* Strict 3-zone Top Bar Contract */}
      <header
        className={`sticky top-0 z-40 h-16 border-b transition-colors duration-300 ${
          scrolled
            ? 'bg-[#101010]/98 border-[#C7A875]/25'
            : 'bg-[#101010]/90 hairline-border'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <Link
            to="/"
            className="font-display text-2xl tracking-[0.18em] text-[#F2EBDD] whitespace-nowrap shrink-0 hover:text-[#C7A875] transition-colors"
          >
            OBSIDIAN
          </Link>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#B8B0A3]">
            {navLinks.map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                    active ? 'text-[#F2EBDD]' : 'hover:text-[#F2EBDD]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C7A875]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="hidden md:flex items-center shrink-0">
            <Link
              to={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
              className="px-5 py-2 bg-[#C7A875] text-[#101010] text-xs font-semibold tracking-wide hover:bg-[#d6ba8b] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? (isAdmin ? 'Admin Console' : 'Dashboard') : 'Sign In'}
            </Link>
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#F2EBDD] cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Animated Mobile Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="md:hidden border-b hairline-border bg-[#191817] px-6 py-5 space-y-4"
            >
              <nav className="flex flex-col space-y-3 text-sm">
                {navLinks.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="text-[#F2EBDD] py-1.5"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/challenges"
                  onClick={() => setMenuOpen(false)}
                  className="text-[#B8B0A3] py-1.5"
                >
                  Challenges
                </Link>
                <Link
                  to="/careers"
                  onClick={() => setMenuOpen(false)}
                  className="text-[#B8B0A3] py-1.5"
                >
                  Careers
                </Link>
                <Link
                  to="/resources"
                  onClick={() => setMenuOpen(false)}
                  className="text-[#B8B0A3] py-1.5"
                >
                  Resources
                </Link>
                <Link
                  to="/about"
                  onClick={() => setMenuOpen(false)}
                  className="text-[#B8B0A3] py-1.5"
                >
                  About
                </Link>
              </nav>
              <Link
                to={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
                onClick={() => setMenuOpen(false)}
                className="block text-center px-5 py-2.5 bg-[#C7A875] text-[#101010] text-sm font-semibold"
              >
                {user ? (isAdmin ? 'Admin Console' : 'Dashboard') : 'Sign In'}
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t hairline-border bg-[#101010]">
        <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            <span className="font-display text-2xl tracking-[0.18em] text-[#F2EBDD]">
              OBSIDIAN
            </span>
            <p className="text-xs text-[#B8B0A3] leading-relaxed max-w-xs">
              The Digital Intelligence Experience. Structured cybersecurity education from first principles to architectural defense.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="text-[#F2EBDD] font-medium mb-3">Curriculum</h3>
            <Link to="/paths" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Learning Paths
            </Link>
            <Link to="/courses" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Courses
            </Link>
            <Link to="/domains" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Cybersecurity Domains
            </Link>
            <Link to="/youtube-hub" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              YouTube Learning Hub
            </Link>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="text-[#F2EBDD] font-medium mb-3">Practice</h3>
            <Link to="/labs" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Practical Labs
            </Link>
            <Link to="/challenges" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Challenges
            </Link>
            <Link to="/exams" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Examination Centre
            </Link>
            <Link to="/verify" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Verify Certificate
            </Link>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="text-[#F2EBDD] font-medium mb-3">Academy</h3>
            <Link to="/about" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              About OBSIDIAN
            </Link>
            <Link to="/careers" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Career Pathways
            </Link>
            <Link to="/resources" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Reference Library
            </Link>
            <Link to="/contact" className="block text-[#B8B0A3] hover:text-[#C7A875] transition-colors">
              Contact
            </Link>
          </div>
        </div>
        <div className="border-t hairline-border">
          <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B8B0A3]">
            <span>© {new Date().getFullYear()} OBSIDIAN Academy</span>
            <span>Authorized educational and defensive practice only.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function DashboardLayout({ mode = 'student' }: { mode?: 'student' | 'admin' }) {
  const { profile, logout, isAdmin } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const studentLinks = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
    { to: '/dashboard/courses', label: 'My Courses', icon: BookOpen },
    { to: '/dashboard/roadmap', label: 'Learning Roadmap', icon: Compass },
    { to: '/dashboard/saved', label: 'Saved Resources', icon: Youtube },
    { to: '/dashboard/exams', label: 'My Examinations', icon: Target },
    { to: '/dashboard/certificates', label: 'Certificates', icon: Award },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
    { to: '/dashboard/profile', label: 'Profile & Settings', icon: User },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
    { to: '/admin/users', label: 'User Management', icon: User },
    { to: '/admin/youtube', label: 'YouTube Hub', icon: Youtube },
    { to: '/admin/announcements', label: 'Announcements', icon: Bell },
    { to: '/admin/audit', label: 'Audit Logs', icon: Shield },
    { to: '/admin/settings', label: 'Security Settings', icon: ShieldCheck },
    { to: '/labs', label: 'Labs Catalogue', icon: FlaskConical },
  ];

  const links = mode === 'admin' ? adminLinks : studentLinks;

  return (
    <div className="min-h-screen bg-[#101010] text-[#F2EBDD] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#141312] border-r hairline-border flex flex-col transition-transform md:translate-x-0 md:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 border-b hairline-border flex items-center justify-between">
          <Link
            to="/"
            className="font-display text-xl tracking-[0.18em] text-[#F2EBDD] whitespace-nowrap"
          >
            OBSIDIAN
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-[#B8B0A3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {links.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? 'bg-[#C7A875]/15 text-[#C7A875]'
                    : 'text-[#B8B0A3] hover:text-[#F2EBDD] hover:bg-[#191817]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t hairline-border space-y-1">
            {mode === 'student' && isAdmin && (
              <Link
                to="/admin"
                className="flex items-center gap-3 px-3 py-2.5 text-sm text-[#C7A875] hover:bg-[#191817]"
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Admin Console</span>
              </Link>
            )}
            {mode === 'admin' && (
              <Link
                to="/dashboard"
                className="flex items-center gap-3 px-3 py-2.5 text-sm text-[#C7A875] hover:bg-[#191817]"
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Student View</span>
              </Link>
            )}
            <Link
              to="/courses"
              className="flex items-center gap-3 px-3 py-2.5 text-sm text-[#B8B0A3] hover:text-[#F2EBDD] hover:bg-[#191817]"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Course Catalogue</span>
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t hairline-border space-y-3">
          <div className="px-2 space-y-1.5">
            <p className="text-sm font-medium text-[#F2EBDD] truncate">
              {profile?.displayName || 'Learner'}
            </p>
            {isAdmin ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] tracking-wider uppercase border border-[#C7A875]/60 text-[#C7A875]">
                <Shield className="w-3 h-3 shrink-0" />
                Administrator
              </span>
            ) : (
              <p className="text-xs text-[#B8B0A3] truncate">Student</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#B8B0A3] hover:text-[#F2EBDD] hover:bg-[#191817] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b hairline-border bg-[#101010] px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-1.5 text-[#F2EBDD]"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm text-[#B8B0A3] truncate">
              {mode === 'admin' ? 'Administration Console' : 'Student Workspace'}
            </span>
            {isAdmin && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] tracking-wider uppercase border border-[#C7A875]/60 text-[#C7A875] shrink-0">
                <Shield className="w-3 h-3" />
                Administrator
              </span>
            )}
          </div>
          <Link
            to="/youtube-hub"
            className="text-xs text-[#C7A875] hover:text-[#F2EBDD] transition-colors whitespace-nowrap shrink-0"
          >
            YouTube Learning Hub
          </Link>
        </header>

        <main className="flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

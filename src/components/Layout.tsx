import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Bell,
  BookOpen,
  Brain,
  Compass,
  Crosshair,
  FlaskConical,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Network,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Target,
  Terminal,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { HERO_MEDIA } from '../data/catalog';
import { BRAND_DIVISIONS, DRAQENOR_BRAND } from '../data/brand';
import { DraqenorLogo } from './DraqenorLogo';
import { OfflineIndicator, PWAInstallButton } from './PWAControls';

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
    { to: '/courses', label: 'Academy' },
    { to: '/cyber-labs', label: 'Cyber Labs' },
    { to: '/soc-centre', label: 'SOC Range' },
    { to: '/ai-mentor', label: 'AI Mentor' },
    { to: '/ecosystem', label: 'Ecosystem' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#080C12] text-[#F2F6F9]">
      {/* Strict 3-zone floating frosted dark navigation */}
      <header
        className={`sticky top-0 z-40 h-16 border-b transition-colors duration-300 surface-glass-dark ${
          scrolled ? 'border-[#2A3946]' : 'border-[#2A3946]/60'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand insignia + wordmark */}
          <Link
            to="/"
            className="whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8BC7D8]"
            aria-label="DRAQENOR — Cyber Intelligence Academy home"
          >
            <DraqenorLogo variant="horizontal" theme="dark" size="sm" animated />
          </Link>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#A9B8C5]">
            {navLinks.map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                    active ? 'text-[#F2F6F9]' : 'hover:text-[#F2F6F9]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#8BC7D8]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Install PWA + 1 primary action */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <PWAInstallButton compact />
            <Link
              to={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
              className="px-5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold tracking-wide hover:bg-[#A6D7E5] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? (isAdmin ? 'Admin Console' : 'Dashboard') : 'Sign In'}
            </Link>
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#F2F6F9] cursor-pointer"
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
              className="md:hidden border-b border-[#2A3946] bg-[#121B25] px-6 py-5 space-y-4"
            >
              <nav className="flex flex-col space-y-2.5 text-sm">
                <Link to="/" onClick={() => setMenuOpen(false)} className="text-[#F2F6F9] py-1.5">
                  Home
                </Link>
                {navLinks.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="text-[#F2F6F9] py-1.5"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link to="/missions" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Mission Control
                </Link>
                <Link to="/threat-intel" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Threat Intelligence
                </Link>
                <Link to="/community" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Community
                </Link>
                <Link to="/skill-passport" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Skill Passport
                </Link>
                <Link to="/youtube-hub" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Video Learning Hub
                </Link>
                <Link to="/labs" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Classic Lab Workbooks
                </Link>
                <Link to="/challenges" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  CTF Arena
                </Link>
                <Link to="/exams" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Exams
                </Link>
                <Link to="/careers" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Careers
                </Link>
                <Link to="/resources" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Resources
                </Link>
                <Link to="/about" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  About
                </Link>
                <Link to="/verify" onClick={() => setMenuOpen(false)} className="text-[#A9B8C5] py-1.5">
                  Verify Certificate
                </Link>
              </nav>
              <PWAInstallButton />
              <Link
                to={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
                onClick={() => setMenuOpen(false)}
                className="block text-center px-5 py-2.5 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold"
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

      {/* Architectural DRAQENOR Footer */}
      <footer className="border-t border-[#2A3946] bg-[#080C12]">
        <div className="h-px titanium-divider w-full" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Link to="/" className="inline-flex">
              <DraqenorLogo variant="horizontal" theme="dark" showDescriptor size="md" />
            </Link>
            <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#8BC7D8]">
              {DRAQENOR_BRAND.tagline}
            </p>
            <p className="text-xs text-[#A9B8C5] leading-relaxed max-w-xs">
              Structured cybersecurity education, threat intelligence, operational labs, research, and verified assessments engineered with precision.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="text-[#F2F6F9] font-medium mb-3">Divisions</h3>
            {BRAND_DIVISIONS.map((div) => (
              <Link
                key={div.id}
                to={div.route}
                className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors"
              >
                {div.name}
              </Link>
            ))}
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="text-[#F2F6F9] font-medium mb-3">Platform</h3>
            <Link to="/courses" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              Courses
            </Link>
            <Link to="/domains" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              Cybersecurity Domains
            </Link>
            <Link to="/exams" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              Examination Centre
            </Link>
            <Link to="/verify" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              Verify Certificate
            </Link>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="text-[#F2F6F9] font-medium mb-3">Institute</h3>
            <Link to="/about" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              About DRAQENOR
            </Link>
            <Link to="/careers" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              Career Pathways
            </Link>
            <Link to="/resources" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              Reference Library
            </Link>
            <Link to="/contact" className="block text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors">
              Contact
            </Link>
          </div>
        </div>
        <div className="border-t border-[#2A3946]/70">
          <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A9B8C5]">
            <span>© {new Date().getFullYear()} DRAQENOR — Cyber Intelligence Academy</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9BAC7]">
              {DRAQENOR_BRAND.designPhilosophy}
            </span>
          </div>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
}

export function DashboardLayout({ mode = 'student' }: { mode?: 'student' | 'admin' }) {
  const { profile, logout, isAdmin } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdminMode = mode === 'admin';

  const studentLinks = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
    { to: '/dashboard/courses', label: 'My Courses', icon: BookOpen },
    { to: '/dashboard/roadmap', label: 'Learning Roadmap', icon: Compass },
    { to: '/cyber-labs', label: 'Cyber Labs', icon: Terminal },
    { to: '/cyber-labs/packet-tracer', label: 'Packet Tracer Lab', icon: Network },
    { to: '/missions', label: 'Mission Control', icon: Crosshair },
    { to: '/soc-centre', label: 'SOC Range', icon: ShieldAlert },
    { to: '/ai-mentor', label: 'AI Mentor', icon: Brain },
    { to: '/skill-passport', label: 'Skill Passport', icon: ShieldCheck },
    { to: '/community', label: 'Community', icon: MessageSquare },
    { to: '/dashboard/saved', label: 'Saved Resources', icon: Youtube },
    { to: '/dashboard/exams', label: 'My Examinations', icon: Target },
    { to: '/dashboard/certificates', label: 'My Certificates', icon: Award },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
    { to: '/dashboard/profile', label: 'Profile & Settings', icon: User },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
    { to: '/admin/instructor', label: 'Instructor Console', icon: Globe },
    { to: '/admin/cyber-labs', label: 'Cyber Labs Control', icon: Terminal },
    { to: '/admin/certificates', label: 'Certificates & PT', icon: Award },
    { to: '/admin/users', label: 'User Management', icon: User },
    { to: '/admin/youtube', label: 'Video & Channels', icon: Youtube },
    { to: '/admin/announcements', label: 'Announcements', icon: Bell },
    { to: '/admin/audit', label: 'Audit Logs', icon: Shield },
    { to: '/admin/settings', label: 'Security Settings', icon: ShieldCheck },
    { to: '/labs', label: 'Labs Catalogue', icon: FlaskConical },
  ];

  const links = isAdminMode ? adminLinks : studentLinks;

  return (
    <div
      className={`min-h-screen flex ${
        isAdminMode
          ? 'bg-[#080C12] text-[#F2F6F9]'
          : 'bg-[#F1F5F7] text-[#15232D]'
      }`}
    >
      {/* Precision Dark Sidebar (anchors both Porcelain Student Workspace & Dark Command Centre) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#121B25] border-r border-[#2A3946] text-[#F2F6F9] flex flex-col transition-transform md:translate-x-0 md:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#2A3946] flex items-center justify-between">
          <Link
            to="/"
            className="whitespace-nowrap hover:opacity-90 transition-opacity"
            aria-label="DRAQENOR home"
          >
            <DraqenorLogo variant="horizontal" theme="dark" size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-[#A9B8C5] cursor-pointer"
            aria-label="Close sidebar"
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
                    ? 'bg-[#202D39] text-[#8BC7D8]'
                    : 'text-[#A9B8C5] hover:text-[#F2F6F9] hover:bg-[#18212B]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#2A3946] space-y-1">
            {mode === 'student' && isAdmin && (
              <Link
                to="/admin"
                className="flex items-center gap-3 px-3 py-2.5 text-sm text-[#8BC7D8] hover:bg-[#18212B]"
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Admin Console</span>
              </Link>
            )}
            {mode === 'admin' && (
              <Link
                to="/dashboard"
                className="flex items-center gap-3 px-3 py-2.5 text-sm text-[#8BC7D8] hover:bg-[#18212B]"
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Student View</span>
              </Link>
            )}
            <Link
              to="/courses"
              className="flex items-center gap-3 px-3 py-2.5 text-sm text-[#A9B8C5] hover:text-[#F2F6F9] hover:bg-[#18212B]"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Course Catalogue</span>
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-[#2A3946] space-y-3">
          <div className="px-2 space-y-1.5">
            <p className="text-sm font-medium text-[#F2F6F9] truncate">
              {profile?.displayName || 'Learner'}
            </p>
            {isAdmin ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono tracking-wider uppercase border border-[#8BC7D8]/50 text-[#8BC7D8]">
                <Shield className="w-3 h-3 shrink-0" />
                Administrator
              </span>
            ) : (
              <p className="text-xs text-[#A9B8C5] truncate">Student</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#A9B8C5] hover:text-[#F2F6F9] hover:bg-[#18212B] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content with Distinct Architectural Environment Backdrop */}
      <div className="relative flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Atmospheric architectural environment layer */}
        <div className="pointer-events-none fixed inset-0 md:left-64 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={isAdminMode ? HERO_MEDIA.command : HERO_MEDIA.atrium}
            alt=""
            className={`w-full h-full object-cover ${
              isAdminMode ? 'opacity-[0.14]' : 'opacity-[0.18]'
            }`}
          />
          <div
            className={`absolute inset-0 ${
              isAdminMode
                ? 'bg-gradient-to-b from-[#080C12]/80 via-[#080C12]/90 to-[#080C12]'
                : 'bg-gradient-to-b from-[#F1F5F7]/75 via-[#F1F5F7]/88 to-[#F1F5F7]'
            }`}
          />
        </div>

        <header
          className={`relative z-10 h-16 border-b px-6 flex items-center justify-between gap-4 ${
            isAdminMode
              ? 'border-[#2A3946] surface-glass-dark'
              : 'border-[#D3DEE5] surface-glass-light'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={`md:hidden p-1.5 cursor-pointer ${
                isAdminMode ? 'text-[#F2F6F9]' : 'text-[#15232D]'
              }`}
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span
              className={`text-sm font-medium truncate ${
                isAdminMode ? 'text-[#A9B8C5]' : 'text-[#586B79]'
              }`}
            >
              {isAdminMode ? 'Intelligence Command Centre' : 'Learning Workspace'}
            </span>
            {isAdmin && (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono tracking-wider uppercase shrink-0 border ${
                  isAdminMode
                    ? 'border-[#8BC7D8]/50 text-[#8BC7D8]'
                    : 'border-[#477F9B]/50 text-[#477F9B]'
                }`}
              >
                <Shield className="w-3 h-3" />
                Administrator
              </span>
            )}
          </div>
          <Link
            to="/youtube-hub"
            className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isAdminMode
                ? 'text-[#8BC7D8] hover:text-[#F2F6F9]'
                : 'text-[#477F9B] hover:text-[#15232D]'
            }`}
          >
            Video Learning Centre
          </Link>
        </header>

        <main className="relative z-10 flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
      <OfflineIndicator />
    </div>
  );
}

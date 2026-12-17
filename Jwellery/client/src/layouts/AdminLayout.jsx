import { useEffect, useState } from 'react';
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Package,
  FolderOpen,
  ShoppingCart,
  Users,
  Tag,
  Image,
  Star,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  PlusCircle,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import TariniLogo from '../components/common/TariniLogo';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderOpen },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/banners', label: 'Banners', icon: Image },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('tarini_admin_theme') === 'dark'
  );
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem('tarini_admin_theme', darkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('admin-dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('admin-dark');
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out of Tarini Admin.');
    navigate('/admin/login');
  };

  const currentPage =
    navItems.find((item) =>
      item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to)
    )?.label || 'Admin';

  return (
    <div className="flex h-[100dvh] bg-[#FAF8F5] text-[#24171A] overflow-hidden font-sans">
      {/* Mobile Drawer Backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#190D10]/70 backdrop-blur-xs z-40 md:hidden print:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar: Mobile Drawer (<md), Collapsible Tablet Rail/Full (md-lg), Desktop Fixed (xl) */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 bg-[#190D10] border-r border-[#C69B45]/20 flex flex-col transition-all duration-200 print:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${collapsed ? 'w-[260px] md:w-[76px]' : 'w-[260px] md:w-64'}`}
      >
        {/* Brand Header */}
        <div
          className={`border-b border-[#C69B45]/15 flex items-center ${
            collapsed ? 'justify-center px-3 py-4' : 'justify-between px-5 py-4'
          }`}
        >
          <Link
            to="/admin"
            className="shrink-0 outline-none focus:outline-none"
          >
            <TariniLogo variant="dark" size="sm" iconOnly={collapsed} />
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="md:hidden text-white/70 hover:text-white p-1.5 rounded-lg"
          >
            <X size={18} />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden md:inline-flex text-white/50 hover:text-[#E8D7B5] p-1.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-3 px-2.5 overflow-y-auto space-y-0.5">
          {!collapsed && (
            <p className="text-[#E8D7B5]/45 text-[10px] font-semibold uppercase tracking-[0.2em] px-3 py-1.5">
              Management
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                onClick={() => setSidebarOpen(false)}
                title={collapsed ? item.label : undefined}
                className={`flex items-center rounded-xl text-xs transition-colors ${
                  collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#C69B45]/18 text-[#E8D7B5] font-semibold border border-[#C69B45]/30'
                    : 'text-white/70 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon
                  size={17}
                  className={`shrink-0 ${isActive ? 'text-[#C69B45]' : 'text-white/55'}`}
                />
                {!collapsed && (
                  <>
                    <span className="truncate">{item.label}</span>
                    {isActive && <ChevronRight size={14} className="ml-auto text-[#C69B45] shrink-0" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Profile & Actions */}
        <div className="p-3 border-t border-[#C69B45]/15 bg-[#140A0D] space-y-2.5">
          <div
            className={`flex items-center rounded-xl bg-white/5 border border-white/10 ${
              collapsed ? 'justify-center p-2' : 'gap-2.5 p-2'
            }`}
          >
            <Avatar className="w-8 h-8 shrink-0">
              <AvatarFallback className="bg-gradient-to-br from-[#C69B45] to-[#8F6E2A] text-[#190D10] font-bold text-xs">
                {user?.name?.[0]?.toUpperCase() || 'A'}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-white text-xs font-medium truncate">
                  {user?.name || 'Tarini Admin'}
                </p>
                <p className="text-white/45 text-[10.5px] truncate">
                  {user?.email || 'admin@tarini.com'}
                </p>
              </div>
            )}
          </div>

          <div className={`flex ${collapsed ? 'flex-col gap-1.5' : 'gap-2'}`}>
            <Button
              asChild
              variant="ghost"
              size="sm"
              title="Open Storefront"
              className="flex-1 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white text-[11px] h-8 px-2"
            >
              <Link to="/">
                <ExternalLink size={13} />
                {!collapsed && <span>Store</span>}
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              title="Sign Out"
              className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-300 hover:text-red-200 text-[11px] h-8 px-2"
            >
              <LogOut size={13} />
              {!collapsed && <span>Logout</span>}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="bg-white border-b border-[#EAE3DB] px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              className="md:hidden p-2 rounded-lg text-[#24171A] hover:bg-[#FAF8F5] transition-colors shrink-0"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>

            {collapsed && (
              <button
                type="button"
                className="hidden md:inline-flex p-2 rounded-lg text-[#24171A] hover:bg-[#FAF8F5] transition-colors shrink-0"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen size={18} />
              </button>
            )}

            <div className="min-w-0">
              <p className="text-sm sm:text-base font-serif font-medium text-[#24171A] tracking-tight truncate">
                {currentPage}
              </p>
              <p className="text-[11px] text-[#777078] hidden sm:block truncate">
                {new Date().toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-pressed={darkMode}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="bg-[#FAF8F5] hover:bg-[#F3EDE3] text-[#24171A] border-[#EAE3DB] text-xs font-medium h-9 px-2.5 sm:px-3 rounded-xl cursor-pointer gap-1.5"
            >
              {darkMode ? (
                <>
                  <Sun size={14} className="text-[#C69B45]" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon size={14} className="text-[#777078]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </Button>

            <Button
              asChild
              size="sm"
              className="bg-[#190D10] hover:bg-[#2E181E] text-[#E8D7B5] text-xs font-medium h-9 px-3 rounded-xl"
            >
              <Link to="/admin/products/new">
                <PlusCircle size={14} />
                <span className="hidden sm:inline">Add Product</span>
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="sm"
              className="bg-[#FAF8F5] hover:bg-[#F3EDE3] text-[#24171A] border-[#EAE3DB] text-xs font-medium h-9 px-3 rounded-xl"
              title="Open Tarini Storefront"
            >
              <Link to="/">
                <ExternalLink size={13} className="text-[#C69B45]" />
                <span className="hidden sm:inline">View Store</span>
              </Link>
            </Button>
          </div>
        </header>

        {/* Scrollable Outlet */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-6 lg:p-8 bg-[#FAF8F5] print:p-0 print:bg-white">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

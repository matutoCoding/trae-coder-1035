import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Syringe,
  TestTubeDiagonal,
  FlaskConical,
  Package,
  HeartHandshake,
  Trash2,
  Droplets,
  ChevronDown,
  X,
} from 'lucide-react';
import { cn } from '@/utils';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { path: '/', label: '业务概览', icon: LayoutDashboard },
  { path: '/donors', label: '献血者档案', icon: Users },
  { path: '/collection', label: '采血登记', icon: Syringe },
  { path: '/testing', label: '血液检测', icon: TestTubeDiagonal },
  { path: '/separation', label: '成分分离', icon: FlaskConical },
  { path: '/inventory', label: '库存管理', icon: Package },
  { path: '/transfusion', label: '临床发血', icon: HeartHandshake },
  { path: '/discard', label: '报废处理', icon: Trash2 },
];

export default function Sidebar({ collapsed, mobileOpen, onMobileClose }: SidebarProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const sidebarContent = (
    <div
      className={cn(
        'h-full bg-gradient-to-b from-slate-800 to-slate-900 text-slate-200 flex flex-col transition-all duration-300',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      <div className="h-16 flex items-center px-4 border-b border-slate-700/50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shrink-0 shadow-lg shadow-primary-900/30">
            <Droplets className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white leading-tight">血站管理系统</span>
              <span className="text-[10px] text-slate-400 leading-tight">BLOOD BANK SYSTEM</span>
            </div>
          )}
        </div>
        {mobileOpen && (
          <button
            className="ml-auto lg:hidden p-1 rounded hover:bg-slate-700"
            onClick={onMobileClose}
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onMobileClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative',
                active
                  ? 'bg-primary-600/90 text-white shadow-lg shadow-primary-900/20'
                  : 'text-slate-300 hover:bg-slate-700/50 hover:text-white',
                collapsed && 'justify-center px-0'
              )}
            >
              <Icon
                className={cn(
                  'w-5 h-5 shrink-0 transition-transform duration-200',
                  active ? 'scale-105' : 'group-hover:scale-105'
                )}
              />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && active && (
                <ChevronDown className="w-4 h-4 ml-auto rotate-[-90deg] opacity-70" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-4 border-t border-slate-700/50 shrink-0">
          <div className="p-3 rounded-lg bg-slate-700/30 border border-slate-600/30">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-success-500 animate-pulse" />
              <span className="text-xs text-slate-400">系统运行正常</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              版本 v1.0.0 &copy; 2026
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0 z-30">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden animate-fade-in"
            onClick={onMobileClose}
          />
          <aside className="fixed inset-y-0 left-0 z-50 lg:hidden shrink-0">
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}

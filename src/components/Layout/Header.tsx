import { Bell, Search, Menu, User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils';

interface HeaderProps {
  onMenuClick: () => void;
  onMobileMenuClick: () => void;
}

export default function Header({ onMenuClick, onMobileMenuClick }: HeaderProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/70 sticky top-0 z-20 shrink-0">
      <div className="h-full px-4 lg:px-6 flex items-center gap-4">
        <button
          className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
          onClick={onMobileMenuClick}
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          className="hidden lg:flex p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="搜索献血者、血袋编号、申请单..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-100/60 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-1 ml-auto">
          <button className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
          </button>

          <button className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors">
            <Settings className="w-5 h-5" />
          </button>

          <div className="h-8 w-px bg-slate-200 mx-2" />

          <div className="relative">
            <button
              className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-slate-100 transition-colors"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-semibold">
                管
              </div>
              <div className="hidden sm:flex flex-col text-left leading-tight">
                <span className="text-sm font-medium text-slate-700">管理员</span>
                <span className="text-xs text-slate-500">系统管理员</span>
              </div>
              <ChevronDown className={cn('w-4 h-4 text-slate-500 transition-transform', userMenuOpen && 'rotate-180')} />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-dropdown border border-slate-200 py-1 animate-scale-in origin-top-right">
                <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                  <User className="w-4 h-4" />
                  个人信息
                </button>
                <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                  <Settings className="w-4 h-4" />
                  账户设置
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                  <LogOut className="w-4 h-4" />
                  退出登录
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

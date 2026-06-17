import { Eye, Edit2, Trash2, MoreHorizontal } from 'lucide-react';
import { cn } from '@/utils';
import { useState } from 'react';

export interface ActionItem {
  key: string;
  label: string;
  icon?: 'view' | 'edit' | 'delete' | 'custom';
  customIcon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}

interface ActionButtonProps {
  actions: ActionItem[];
  mode?: 'icons' | 'dropdown';
  className?: string;
}

const iconMap = {
  view: Eye,
  edit: Edit2,
  delete: Trash2,
};

export default function ActionButton({ actions, mode = 'icons', className }: ActionButtonProps) {
  const [open, setOpen] = useState(false);

  if (mode === 'icons') {
    return (
      <div className={cn('flex items-center gap-1', className)}>
        {actions.slice(0, 3).map((action) => {
          const Icon = action.icon ? iconMap[action.icon as keyof typeof iconMap] : null;
          return (
            <button
              key={action.key}
              onClick={action.onClick}
              disabled={action.disabled}
              className={cn(
                'p-1.5 rounded-md transition-all duration-150 disabled:opacity-40',
                action.danger
                  ? 'text-red-500 hover:bg-red-50 hover:text-red-600'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
              )}
              title={action.label}
            >
              {action.customIcon || (Icon && <Icon className="w-4 h-4" />)}
            </button>
          );
        })}
        {actions.length > 3 && (
          <div className="relative">
            <button
              onClick={() => setOpen(!open)}
              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {open && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
                <div className="absolute right-0 mt-1 w-36 bg-white rounded-lg shadow-dropdown border border-slate-200 py-1 z-20 animate-scale-in origin-top-right">
                  {actions.slice(3).map((action) => (
                    <button
                      key={action.key}
                      onClick={() => {
                        action.onClick();
                        setOpen(false);
                      }}
                      disabled={action.disabled}
                      className={cn(
                        'w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors disabled:opacity-40',
                        action.danger
                          ? 'text-red-600 hover:bg-red-50'
                          : 'text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-dropdown border border-slate-200 py-1 z-20 animate-scale-in origin-top-right">
            {actions.map((action) => {
              const Icon = action.icon ? iconMap[action.icon as keyof typeof iconMap] : null;
              return (
                <button
                  key={action.key}
                  onClick={() => {
                    action.onClick();
                    setOpen(false);
                  }}
                  disabled={action.disabled}
                  className={cn(
                    'w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors disabled:opacity-40',
                    action.danger
                      ? 'text-red-600 hover:bg-red-50'
                      : 'text-slate-700 hover:bg-slate-50'
                  )}
                >
                  {action.customIcon || (Icon && <Icon className="w-4 h-4 shrink-0" />)}
                  {action.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

import { ChevronRight, FolderSearch } from 'lucide-react'
import { useStore } from '@/store'
import { CyberSharkLogo } from '@/components/ui'
import { NAV_GROUPS } from '@/config/navigation'
import clsx from 'clsx'

export function Sidebar() {
  const { activePage, setActivePage, activeInvestigationId } = useStore()

  return (
    <aside className="w-60 flex-shrink-0 flex flex-col bg-cyber-surface h-full shadow-enterprise-lg">
      <div className="px-5 py-6">
        <div className="flex items-center gap-3">
          <CyberSharkLogo size="md" />
          <div>
            <div className="font-semibold text-[var(--cs-text)] text-[15px] leading-tight">
              Cyber Shark
            </div>
            <div className="text-[10px] text-[var(--cs-text-muted)] font-medium tracking-wide mt-0.5">
              Enterprise SOC
            </div>
          </div>
        </div>
      </div>

      {activePage === 'investigation' && (
        <div className="mx-4 mb-4 px-3 py-3 rounded-lg bg-[var(--cs-accent-muted)]">
          <div className="flex items-center gap-2 mb-1">
            <FolderSearch size={12} className="text-[var(--cs-accent)]" />
            <span className="text-[10px] font-semibold text-[var(--cs-accent)] uppercase tracking-wider">Active Case</span>
          </div>
          <div className="text-xs font-medium text-[var(--cs-text)] truncate">{activeInvestigationId}</div>
          <div className="text-[10px] text-[var(--cs-text-muted)] mt-0.5">Operation Shadow Invoice</div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="mb-6">
            <div className="section-label px-3 mb-2">{group.label}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activePage === item.id
                const Icon = item.icon

                return (
                  <button
                    key={item.id}
                    onClick={() => setActivePage(item.id)}
                    className={clsx(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-enterprise group',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)]',
                      isActive
                        ? 'bg-[var(--cs-accent-muted)] text-[var(--cs-accent)] font-medium'
                        : 'text-[var(--cs-text-secondary)] hover:bg-[var(--cs-accent-muted)] hover:text-[var(--cs-text)]',
                    )}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon size={16} className="flex-shrink-0 opacity-80" />
                    <span className="flex-1 text-left text-[13px]">{item.label}</span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded bg-[var(--cs-accent-muted)] text-[var(--cs-accent)]">
                        {item.badge}
                      </span>
                    )}
                    {isActive && <ChevronRight size={12} className="opacity-60" />}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 mt-auto">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-lg bg-[var(--cs-accent)] flex items-center justify-center text-[10px] font-bold text-white">
            YS
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-[var(--cs-text)] truncate">Yashwanth Setty</div>
            <div className="text-[10px] text-[var(--cs-text-muted)]">Security Analyst</div>
          </div>
          <div className="w-2 h-2 bg-emerald-500 rounded-full" title="Online" />
        </div>
      </div>
    </aside>
  )
}

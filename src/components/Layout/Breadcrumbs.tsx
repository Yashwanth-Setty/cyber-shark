import { ChevronRight } from 'lucide-react'
import { PAGE_META } from '../../config/navigation'
import { useStore } from '../../store'

export default function Breadcrumbs() {
  const activePage = useStore((s) => s.activePage)
  const meta = PAGE_META[activePage]
  if (!meta) return null

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-500">
      {meta.breadcrumb.map((crumb, i) => (
        <span key={crumb} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={12} className="text-slate-600" />}
          <span className={i === meta.breadcrumb.length - 1 ? 'text-slate-300 font-medium' : ''}>
            {crumb}
          </span>
        </span>
      ))}
    </nav>
  )
}

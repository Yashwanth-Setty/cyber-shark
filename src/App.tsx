import { Suspense, lazy, useCallback, useEffect } from 'react'
import { useStore } from '@/store'
import { shouldIgnoreGlobalShortcut } from '@/lib/keyboard'
import { IconRail } from '@/components/Layout/IconRail'
import { Header } from '@/components/Layout/Header'
import { CommandPalette } from '@/components/CommandPalette'
import { CopilotAssistant } from '@/components/AICopilot/CopilotAssistant'
import { ToastContainer } from '@/components/ui/ToastProvider'
import KeyboardShortcutsOverlay from '@/components/KeyboardShortcuts'
import { CyberSharkLoader } from '@/components/ui/CyberSharkLoader'
import { NewInvestigationModal } from '@/components/investigation/NewInvestigationModal'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { applyTheme } from '@/design/themes'

const InvestigationWorkspace = lazy(() =>
  import('@/pages/InvestigationWorkspace').then((m) => ({ default: m.InvestigationWorkspace })),
)
const Dashboard = lazy(() => import('@/pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const ScreenshotAnalysis = lazy(() => import('@/pages/ScreenshotAnalysis').then((m) => ({ default: m.ScreenshotAnalysis })))
const URLAnalysis = lazy(() => import('@/pages/URLAnalysis').then((m) => ({ default: m.URLAnalysis })))
const EmailAnalysis = lazy(() => import('@/pages/EmailAnalysis').then((m) => ({ default: m.EmailAnalysis })))
const DocumentAnalysis = lazy(() => import('@/pages/DocumentAnalysis').then((m) => ({ default: m.DocumentAnalysis })))
const LogInvestigation = lazy(() => import('@/pages/LogInvestigation').then((m) => ({ default: m.LogInvestigation })))
const ThreatIntelligence = lazy(() => import('@/pages/ThreatIntelligence').then((m) => ({ default: m.ThreatIntelligence })))
const SecurityAssistant = lazy(() => import('@/pages/SecurityAssistant').then((m) => ({ default: m.SecurityAssistant })))
const HistoryPage = lazy(() => import('@/pages/History').then((m) => ({ default: m.HistoryPage })))
const SettingsPage = lazy(() => import('@/pages/Settings').then((m) => ({ default: m.SettingsPage })))
const ReportPreview = lazy(() => import('@/pages/ReportPreview').then((m) => ({ default: m.ReportPreview })))

const PAGE_MAP: Record<string, React.ComponentType> = {
  investigation: InvestigationWorkspace,
  dashboard: Dashboard,
  screenshot: ScreenshotAnalysis,
  url: URLAnalysis,
  email: EmailAnalysis,
  document: DocumentAnalysis,
  logs: LogInvestigation,
  'threat-intel': ThreatIntelligence,
  assistant: SecurityAssistant,
  history: HistoryPage,
  settings: SettingsPage,
  report: ReportPreview,
}

function PageSkeleton() {
  return <CyberSharkLoader fullWidth />
}

export default function App() {
  const activePage = useStore((s) => s.activePage)
  const theme = useStore((s) => s.theme)
  const newInvestigationModalOpen = useStore((s) => s.newInvestigationModalOpen)
  const copilotOpen = useStore((s) => s.copilotOpen)
  const commandPaletteOpen = useStore((s) => s.commandPaletteOpen)
  const shortcutsOpen = useStore((s) => s.shortcutsOpen)
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen)
  const setShortcutsOpen = useStore((s) => s.setShortcutsOpen)
  const setActivePage = useStore((s) => s.setActivePage)
  const setNewInvestigationModalOpen = useStore((s) => s.setNewInvestigationModalOpen)

  const closeNewInvestigationModal = useCallback(() => {
    setNewInvestigationModalOpen(false)
  }, [setNewInvestigationModalOpen])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (shouldIgnoreGlobalShortcut(e)) return

      if (newInvestigationModalOpen || shortcutsOpen || copilotOpen) return

      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
        return
      }

      if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        setShortcutsOpen(true)
        return
      }

      if (e.key === 'Escape') {
        setShortcutsOpen(false)
        setCommandPaletteOpen(false)
        return
      }

      if (commandPaletteOpen) return

      if (e.key === 'g' && !e.metaKey && !e.ctrlKey) {
        const wait = (ev: KeyboardEvent) => {
          if (shouldIgnoreGlobalShortcut(ev)) {
            window.removeEventListener('keydown', wait)
            return
          }
          if (ev.key === 'd') setActivePage('dashboard')
          if (ev.key === 'i') setActivePage('investigation')
          if (ev.key === 'a') setActivePage('assistant')
          if (ev.key === 'r') setActivePage('report')
          window.removeEventListener('keydown', wait)
        }
        window.addEventListener('keydown', wait)
        setTimeout(() => window.removeEventListener('keydown', wait), 1000)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [
    newInvestigationModalOpen,
    shortcutsOpen,
    copilotOpen,
    commandPaletteOpen,
    setCommandPaletteOpen,
    setShortcutsOpen,
    setActivePage,
  ])

  const PageComponent = PAGE_MAP[activePage] ?? InvestigationWorkspace

  return (
    <ErrorBoundary>
      <div className="flex h-screen w-screen overflow-hidden bg-[var(--cs-bg)]">
      <IconRail />

      <div className="flex flex-1 flex-col min-w-0 min-h-0 w-0">
        <Header />

        <main
          id="app-main-content"
          className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden"
        >
          <Suspense fallback={<PageSkeleton />}>
            <div key={activePage} className="w-full min-h-full">
              <PageComponent />
            </div>
          </Suspense>
        </main>
      </div>

      <CommandPalette />
      <CopilotAssistant />
      <ToastContainer />
      <KeyboardShortcutsOverlay />
      <NewInvestigationModal open={newInvestigationModalOpen} onClose={closeNewInvestigationModal} />
    </div>
    </ErrorBoundary>
  )
}

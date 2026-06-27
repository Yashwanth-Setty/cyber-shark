import type { LucideIcon } from 'lucide-react'
import {
  FolderSearch, LayoutDashboard, Camera, Globe, Mail, FileText,
  ScrollText, Shield, Bot, History, Settings, FileBarChart,
} from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  icon: LucideIcon
  badge?: string | null
}

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'investigations',
    label: 'Investigations',
    items: [
      { id: 'investigation', label: 'Investigation Workspace', icon: FolderSearch },
      { id: 'dashboard', label: 'SOC Dashboard', icon: LayoutDashboard },
      { id: 'history', label: 'History', icon: History },
      { id: 'report', label: 'Report Preview', icon: FileBarChart },
    ],
  },
  {
    id: 'analysis',
    label: 'Analysis Tools',
    items: [
      { id: 'screenshot', label: 'Screenshot Analysis', icon: Camera },
      { id: 'url', label: 'URL Analysis', icon: Globe },
      { id: 'email', label: 'Email Analysis', icon: Mail },
      { id: 'document', label: 'Document Analysis', icon: FileText },
      { id: 'logs', label: 'Log Investigation', icon: ScrollText },
    ],
  },
  {
    id: 'intelligence',
    label: 'Intelligence',
    items: [
      { id: 'threat-intel', label: 'Threat Intelligence', icon: Shield, badge: 'NEW' },
    ],
  },
  {
    id: 'ai',
    label: 'AI',
    items: [
      { id: 'assistant', label: 'Security Assistant', icon: Bot },
    ],
  },
  {
    id: 'administration',
    label: 'Administration',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
]

export const PAGE_META: Record<string, { title: string; subtitle: string; breadcrumb: string[] }> = {
  investigation: { title: 'Investigation Workspace', subtitle: 'AI-native SOC investigation', breadcrumb: ['Investigations', 'Workspace'] },
  dashboard: { title: 'SOC Command Center', subtitle: 'Real-time security posture', breadcrumb: ['Investigations', 'Dashboard'] },
  history: { title: 'Investigation History', subtitle: 'Past analyses and reports', breadcrumb: ['Investigations', 'History'] },
  report: { title: 'Investigation Report', subtitle: 'Executive report preview', breadcrumb: ['Investigations', 'Report'] },
  screenshot: { title: 'Screenshot Analysis', subtitle: 'Phishing & social engineering detection', breadcrumb: ['Analysis Tools', 'Screenshot'] },
  url: { title: 'URL Analysis', subtitle: 'Malicious URL inspection', breadcrumb: ['Analysis Tools', 'URL'] },
  email: { title: 'Email Analysis', subtitle: 'Phishing & BEC detection', breadcrumb: ['Analysis Tools', 'Email'] },
  document: { title: 'Document Analysis', subtitle: 'Macro & malware detection', breadcrumb: ['Analysis Tools', 'Document'] },
  logs: { title: 'Log Investigation', subtitle: 'Security log parsing', breadcrumb: ['Analysis Tools', 'Logs'] },
  'threat-intel': { title: 'Threat Intelligence', subtitle: 'Multi-feed IOC search', breadcrumb: ['Intelligence', 'Threat Intel'] },
  assistant: { title: 'Security Assistant', subtitle: 'AI security analyst', breadcrumb: ['AI', 'Assistant'] },
  settings: { title: 'Settings', subtitle: 'Platform configuration', breadcrumb: ['Administration', 'Settings'] },
}

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

export function getNavGroup(pageId: string): string | undefined {
  return NAV_GROUPS.find((g) => g.items.some((i) => i.id === pageId))?.label
}

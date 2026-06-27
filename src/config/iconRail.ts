import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard, FolderSearch, Search, Camera, Globe, Mail, FileText,
  ScrollText, Shield, Sparkles, FileBarChart, History, Settings, User,
} from 'lucide-react'

export type IconRailAction = 'navigate' | 'command-palette' | 'copilot'

export interface IconRailItem {
  id: string
  label: string
  icon: LucideIcon
  pageId?: string
  action?: IconRailAction
  section?: 'primary' | 'tools' | 'intel' | 'ai' | 'admin'
}

/** Flat icon rail order (collapsed view) */
export const ICON_RAIL_ITEMS: IconRailItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, pageId: 'dashboard', section: 'primary' },
  { id: 'investigation', label: 'Investigation Workspace', icon: FolderSearch, pageId: 'investigation', section: 'primary' },
  { id: 'search', label: 'Search', icon: Search, action: 'command-palette', section: 'primary' },
  { id: 'screenshot', label: 'Screenshot Analysis', icon: Camera, pageId: 'screenshot', section: 'tools' },
  { id: 'url', label: 'URL Analysis', icon: Globe, pageId: 'url', section: 'tools' },
  { id: 'email', label: 'Email Analysis', icon: Mail, pageId: 'email', section: 'tools' },
  { id: 'document', label: 'Document Analysis', icon: FileText, pageId: 'document', section: 'tools' },
  { id: 'logs', label: 'Log Investigation', icon: ScrollText, pageId: 'logs', section: 'tools' },
  { id: 'threat-intel', label: 'Threat Intelligence', icon: Shield, pageId: 'threat-intel', section: 'intel' },
  { id: 'copilot', label: 'AI Copilot', icon: Sparkles, action: 'copilot', section: 'ai' },
  { id: 'report', label: 'Reports', icon: FileBarChart, pageId: 'report', section: 'primary' },
  { id: 'history', label: 'History', icon: History, pageId: 'history', section: 'primary' },
  { id: 'settings', label: 'Settings', icon: Settings, pageId: 'settings', section: 'admin' },
]

export const NAV_EXPANDED_KEY = 'cs-nav-expanded'

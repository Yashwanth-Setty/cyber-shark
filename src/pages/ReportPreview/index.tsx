import { motion } from 'framer-motion'
import {
  FileText, Shield, AlertTriangle, Clock,
  CheckCircle, Target, List, Lightbulb, Printer,
} from 'lucide-react'
import { GlassCard, ThreatBadge, ExportButton, MitreHeatmap } from '@/components/ui'
import { Button } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/ToastProvider'
import {
  WORKSPACE_CASE, EVIDENCE_ITEMS, INVESTIGATION_PROGRESS_STEPS,
} from '@/data/investigationWorkspaceData'
import { MITRE_TECHNIQUES } from '@/data/mockData'
import { useStore } from '@/store'
import { INVESTIGATION_STATUS_CONFIG } from '@/design/tokens'
import { format } from 'date-fns'
import clsx from 'clsx'

export function ReportPreview() {
  const toast = useToast()
  const { workspaceStatus, workspaceSeverity, workspaceTags } = useStore()

  const allIocs = EVIDENCE_ITEMS.flatMap((e) => e.iocs).filter(
    (ioc, i, arr) => arr.findIndex((x) => x.value === ioc.value) === i,
  )
  const allMitre = EVIDENCE_ITEMS.flatMap((e) => e.mitreTechniques).filter(
    (t, i, arr) => arr.findIndex((x) => x.id === t.id) === i,
  )
  const timeline = EVIDENCE_ITEMS.flatMap((e) =>
    e.timeline.map((t) => ({ ...t, evidence: e.title })),
  )

  const recommendations = [
    'Block all identified IOCs at perimeter firewall and email gateway immediately.',
    'Force password reset for all finance department accounts.',
    'Isolate affected endpoints and collect forensic disk images.',
    'Submit samples to threat intel feeds and update detection rules.',
    'Conduct user awareness briefing on invoice phishing TTPs.',
  ]

  const statusCfg = INVESTIGATION_STATUS_CONFIG[workspaceStatus]

  const handlePrint = () => {
    window.print()
    toast.info('Print dialog opened', 'Use Save as PDF for export')
  }

  return (
    <div className="p-6 space-y-6 cyber-grid-bg min-h-full print:p-0 print:bg-white">
      {/* Report header bar */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="print:hidden">
        <GlassCard glow="blue" className="p-4 !rounded-2xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                <FileText size={18} className="text-cyan-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Investigation Report</h2>
                <p className="text-xs text-slate-500">{WORKSPACE_CASE.caseId} · Generated {format(new Date(), 'PPP')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handlePrint}>
                <Printer size={14} /> Print / PDF
              </Button>
              <ExportButton label="Download Report" onClick={() => toast.success('Report exported', 'Saved to downloads folder')} />
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Report document */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="max-w-4xl mx-auto space-y-6"
      >
        {/* Cover */}
        <GlassCard className="p-8 !rounded-2xl border-cyan-500/20">
          <div className="text-center mb-6">
            <div className="text-[10px] font-bold text-cyan-400 tracking-[0.3em] uppercase mb-2">Cyber Shark SOC Platform</div>
            <h1 className="text-2xl font-bold text-white mb-1">{WORKSPACE_CASE.title}</h1>
            <p className="text-sm text-slate-400">{WORKSPACE_CASE.subtitle}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/10">
            {[
              { label: 'Case ID', value: WORKSPACE_CASE.caseId },
              { label: 'Status', value: statusCfg.label },
              { label: 'Severity', value: workspaceSeverity.toUpperCase() },
              { label: 'Risk Score', value: `${WORKSPACE_CASE.overallRiskScore}/100` },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{item.label}</div>
                <div className="text-sm font-semibold text-slate-200">{item.value}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 justify-center mt-4">
            {workspaceTags.map((tag) => (
              <span key={tag} className="px-2 py-0.5 text-[10px] font-medium text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        </GlassCard>

        {/* Executive Summary */}
        <ReportSection icon={Target} title="Executive Summary" color="cyan">
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{WORKSPACE_CASE.incidentSummary}</p>
          <div className="mt-4 flex items-center gap-3">
            <ThreatBadge level={workspaceSeverity} />
            <span className={clsx('text-xs font-semibold px-2 py-1 rounded-lg border', statusCfg.bg, statusCfg.color)}>
              {statusCfg.label}
            </span>
          </div>
        </ReportSection>

        {/* IOC Summary */}
        <ReportSection icon={AlertTriangle} title="IOC Summary" color="red" badge={`${allIocs.length} indicators`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/10">
                  {['Type', 'Indicator', 'Severity', 'Source'].map((h) => (
                    <th key={h} className="text-left py-2 px-3 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allIocs.map((ioc) => (
                  <tr key={ioc.value} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 text-slate-400 uppercase font-bold text-[10px]">{ioc.type}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-200">{ioc.value}</td>
                    <td className="py-2.5 px-3"><ThreatBadge level={ioc.severity as 'critical' | 'high' | 'medium' | 'low'} size="sm" /></td>
                    <td className="py-2.5 px-3 text-slate-500">Evidence Locker</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReportSection>

        {/* MITRE Summary */}
        <ReportSection icon={Shield} title="MITRE ATT&CK Summary" color="purple" badge={`${allMitre.length} techniques`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {allMitre.map((t) => (
              <div key={t.id} className="flex items-center gap-3 p-3 bg-purple-500/5 border border-purple-500/15 rounded-xl">
                <span className="text-xs font-mono font-bold text-purple-300">{t.id}</span>
                <div>
                  <div className="text-xs font-medium text-slate-200">{t.name}</div>
                  <div className="text-[10px] text-slate-500">{t.tactic}</div>
                </div>
              </div>
            ))}
          </div>
          <MitreHeatmap techniques={MITRE_TECHNIQUES} />
        </ReportSection>

        {/* Timeline */}
        <ReportSection icon={Clock} title="Attack Timeline" color="blue">
          <div className="relative pl-6 space-y-4">
            <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-gradient-to-b from-cyan-500/40 to-transparent" />
            {timeline.map((event, i) => (
              <div key={event.id + i} className="relative">
                <div className={clsx(
                  'absolute -left-4 w-3 h-3 rounded-full border-2',
                  event.severity === 'critical' ? 'bg-red-500 border-red-400' :
                  event.severity === 'high' ? 'bg-orange-500 border-orange-400' :
                  'bg-cyan-500 border-cyan-400',
                )} />
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-mono text-cyan-400">{event.time}</span>
                  <span className="text-[10px] text-slate-600">{event.source}</span>
                </div>
                <div className="text-sm font-semibold text-slate-200 mt-0.5">{event.title}</div>
                <div className="text-xs text-slate-400 mt-0.5">{event.description}</div>
                <div className="text-[10px] text-slate-600 mt-0.5">Evidence: {event.evidence}</div>
              </div>
            ))}
          </div>
        </ReportSection>

        {/* Evidence */}
        <ReportSection icon={List} title="Evidence Inventory" color="orange" badge={`${EVIDENCE_ITEMS.length} items`}>
          <div className="space-y-2">
            {EVIDENCE_ITEMS.map((ev) => (
              <div key={ev.id} className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-slate-200">{ev.title}</span>
                  <ThreatBadge level={ev.threatLevel} size="sm" />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{ev.aiSummary.slice(0, 180)}…</p>
              </div>
            ))}
          </div>
        </ReportSection>

        {/* Recommendations */}
        <ReportSection icon={Lightbulb} title="Recommendations" color="green">
          <ol className="space-y-3">
            {recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-xs font-bold text-emerald-400">
                  {i + 1}
                </span>
                <span className="text-sm text-slate-300 leading-relaxed pt-0.5">{rec}</span>
              </li>
            ))}
          </ol>
        </ReportSection>

        {/* Investigation progress */}
        <GlassCard className="p-4 !rounded-2xl">
          <div className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">Investigation Pipeline</div>
          <div className="flex flex-wrap gap-2">
            {INVESTIGATION_PROGRESS_STEPS.map((step, i) => (
              <div key={step} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/25 rounded-lg">
                <CheckCircle size={12} className="text-emerald-400" />
                <span className="text-xs text-emerald-300">{step}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 text-[10px] text-slate-600 text-center">
            Confidential — Cyber Shark SOC Platform · Report generated {format(new Date(), 'PPpp')}
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}

function ReportSection({
  icon: Icon, title, color, badge, children,
}: {
  icon: React.ElementType
  title: string
  color: 'cyan' | 'red' | 'purple' | 'blue' | 'orange' | 'green'
  badge?: string
  children: React.ReactNode
}) {
  const iconColors = {
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    red: 'text-red-400 bg-red-500/10 border-red-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    orange: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
    green: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  }

  return (
    <GlassCard className="p-6 !rounded-2xl">
      <div className="flex items-center gap-3 mb-4">
        <div className={clsx('p-2 rounded-xl border', iconColors[color])}>
          <Icon size={16} />
        </div>
        <h2 className="text-base font-bold text-white flex-1">{title}</h2>
        {badge && (
          <span className="text-[10px] font-bold text-slate-400 bg-white/5 px-2 py-1 rounded-lg border border-white/10">{badge}</span>
        )}
      </div>
      {children}
    </GlassCard>
  )
}

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, Search, Globe, Hash, Mail, AlertTriangle, CheckCircle, ExternalLink, X, Activity } from 'lucide-react'
import { ThreatBadge, RiskScore, IOCTable, SectionHeader } from '@/components/ui'
import { THREAT_INTEL } from '@/data/mockData'
import clsx from 'clsx'

const IOC_EXAMPLES = [
  { label: 'IP Address', value: '185.220.101.45', icon: Globe },
  { label: 'File Hash', value: 'a3f9d8c1b2e45678', icon: Hash },
  { label: 'Domain', value: 'microsofft-login.ru', icon: Globe },
]

const FEED_SOURCES = [
  { name: 'VirusTotal', icon: '🔬', color: 'blue', active: true },
  { name: 'AbuseIPDB', icon: '🚫', color: 'red', active: true },
  { name: 'AlienVault OTX', icon: '👾', color: 'purple', active: true },
  { name: 'Shodan', icon: '🌐', color: 'cyan', active: true },
  { name: 'CISA KEV', icon: '🏛️', color: 'green', active: true },
  { name: 'Emerging Threats', icon: '⚠️', color: 'orange', active: false },
]

type SearchState = 'idle' | 'searching' | 'results'

export function ThreatIntelligence() {
  const [query, setQuery] = useState('')
  const [searchState, setSearchState] = useState<SearchState>('idle')
  const [result, setResult] = useState<(typeof THREAT_INTEL)[keyof typeof THREAT_INTEL] | null>(null)
  const [step, setStep] = useState(0)

  const SEARCH_STEPS = [
    'Querying VirusTotal...',
    'Checking AbuseIPDB...',
    'Searching AlienVault OTX...',
    'Querying Shodan...',
    'Checking CISA KEV database...',
    'Correlating malware families...',
    'Building threat profile...',
  ]

  const startSearch = (q?: string) => {
    const target = q || query
    if (!target) return
    setSearchState('searching')
    setStep(0)
    let s = 0
    const advance = () => {
      s++
      setStep(s)
      if (s < SEARCH_STEPS.length) {
        setTimeout(advance, 350 + Math.random() * 200)
      } else {
        setTimeout(() => {
          const found = THREAT_INTEL[target as keyof typeof THREAT_INTEL] || THREAT_INTEL['185.220.101.45']
          setResult(found)
          setSearchState('results')
        }, 300)
      }
    }
    setTimeout(advance, 150)
  }

  return (
    <div className="p-6 space-y-6 min-h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center">
            <Shield size={17} className="text-blue-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Threat Intelligence</h2>
            <p className="text-xs text-slate-500">Search IOCs across 5+ threat intelligence feeds</p>
          </div>
        </div>
        {searchState !== 'idle' && (
          <button onClick={() => { setSearchState('idle'); setResult(null) }} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#131c2e] border border-[#1e2d45] rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-all">
            <X size={12} /> New Search
          </button>
        )}
      </div>

      {/* Search Box */}
      <div className="cyber-card">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && query && startSearch()}
              placeholder="Search IP, domain, file hash, email, or URL..."
              className="cyber-input pl-9"
            />
          </div>
          <button onClick={() => startSearch()} disabled={!query} className="cyber-button-primary flex items-center gap-2 px-5 disabled:opacity-40">
            <Search size={14} />
            Search
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {IOC_EXAMPLES.map((ex) => {
            const Icon = ex.icon
            return (
              <button key={ex.value} onClick={() => { setQuery(ex.value); startSearch(ex.value) }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0f1520] border border-[#1e2d45] rounded-lg text-[10px] hover:border-blue-500/30 hover:text-blue-400 text-slate-500 transition-all">
                <Icon size={10} />
                <span className="text-slate-600 text-[9px]">{ex.label}:</span>
                <code>{ex.value}</code>
              </button>
            )
          })}
        </div>
      </div>

      {/* Feed Sources */}
      <div className="cyber-card">
        <p className="text-xs font-semibold text-slate-400 mb-3">Connected Intelligence Feeds</p>
        <div className="flex flex-wrap gap-2">
          {FEED_SOURCES.map((feed) => (
            <div key={feed.name} className={clsx('flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all', feed.active ? 'bg-green-500/5 border-green-500/20 text-slate-300' : 'bg-[#0f1520] border-[#1e2d45] text-slate-600')}>
              <span>{feed.icon}</span>
              <span>{feed.name}</span>
              <div className={clsx('w-1.5 h-1.5 rounded-full', feed.active ? 'bg-green-400' : 'bg-slate-600')} />
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {searchState === 'searching' && (
          <motion.div key="searching" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="cyber-card max-w-xl mx-auto">
              <div className="flex items-center gap-3 mb-5">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                  <Shield size={20} className="text-blue-400" />
                </motion.div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">Querying Threat Feeds</p>
                  <p className="text-xs text-blue-400 font-mono">{query}</p>
                </div>
              </div>

              <div className="relative h-1 bg-[#1e2d45] rounded-full overflow-hidden mb-5">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full"
                  animate={{ width: `${(step / SEARCH_STEPS.length) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              <div className="space-y-2">
                {SEARCH_STEPS.map((s, i) => (
                  <motion.div key={i} initial={{ opacity: 0.2 }} animate={{ opacity: i <= step ? 1 : 0.25 }} className="flex items-center gap-3">
                    <div className={clsx('w-4 h-4 rounded-full flex items-center justify-center', i < step ? 'bg-green-500/20' : i === step ? 'bg-blue-500/20' : 'bg-[#1e2d45]')}>
                      {i < step ? <CheckCircle size={10} className="text-green-400" /> : i === step
                        ? <motion.div className="w-2 h-2 bg-blue-400 rounded-full" animate={{ scale: [1, 1.4, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                        : <div className="w-2 h-2 bg-[#2a3d5a] rounded-full" />}
                    </div>
                    <span className={clsx('text-xs', i < step ? 'text-slate-500' : i === step ? 'text-blue-300 font-medium' : 'text-slate-700')}>{s}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {searchState === 'results' && result && (
          <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Summary */}
            <div className="relative overflow-hidden rounded-xl bg-red-900/20 border border-red-500/30 p-5">
              <div className="flex items-start gap-4">
                <RiskScore score={result.riskScore} size="lg" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <ThreatBadge level={result.threatLevel} pulse />
                    <span className="text-xs text-slate-500">{result.type}</span>
                  </div>
                  <code className="text-sm font-mono text-red-300">{result.value}</code>
                  <div className="flex gap-4 mt-2">
                    <span className="text-[11px] text-slate-500">First seen: <span className="text-slate-300">{result.firstSeen}</span></span>
                    <span className="text-[11px] text-slate-500">Last seen: <span className="text-slate-300">{result.lastSeen}</span></span>
                    <span className="text-[11px] text-slate-500">Country: <span className="text-slate-300">{result.country}</span></span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Categories + Malware */}
              <div className="cyber-card">
                <SectionHeader title="Threat Categories" icon={AlertTriangle} />
                <div className="flex flex-wrap gap-2 mb-4">
                  {result.categories.map((c) => (
                    <span key={c} className="text-[10px] px-2 py-1 bg-red-500/10 border border-red-500/20 rounded text-red-400 font-semibold">{c}</span>
                  ))}
                </div>
                <div className="border-t border-[#1e2d45] pt-3 mt-3">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold mb-2">Malware Families</p>
                  <div className="flex flex-wrap gap-2">
                    {result.malwareFamilies.map((f) => (
                      <span key={f} className="text-[10px] px-2 py-1 bg-purple-500/10 border border-purple-500/20 rounded text-purple-400">{f}</span>
                    ))}
                  </div>
                </div>
                <div className="border-t border-[#1e2d45] pt-3 mt-3">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold mb-2">Associated Campaigns</p>
                  <div className="space-y-1">
                    {result.campaigns.map((c) => (
                      <div key={c} className="flex items-center gap-2">
                        <Activity size={10} className="text-orange-400" />
                        <span className="text-xs text-slate-400">{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Detection scores */}
              <div className="cyber-card">
                <SectionHeader title="Intelligence Sources" subtitle="Detection scores" icon={Shield} />
                <div className="space-y-3">
                  {[
                    { name: 'VirusTotal', icon: '🔬', score: result.detections.virusTotal.score, status: result.detections.virusTotal.status },
                    { name: 'AbuseIPDB', icon: '🚫', score: `${result.detections.abuseipdb.score} (${result.detections.abuseipdb.reports} reports)`, status: 'malicious' },
                    { name: 'AlienVault OTX', icon: '👾', score: `${result.detections.alienVault.pulses} pulses`, status: 'malicious' },
                  ].map((d) => (
                    <div key={d.name} className="flex items-center gap-3 p-3 bg-[#0f1520] rounded-lg border border-[#1e2d45]">
                      <span className="text-lg">{d.icon}</span>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-300">{d.name}</p>
                        <p className="text-[11px] text-slate-500">{d.score}</p>
                      </div>
                      <ThreatBadge level="critical" size="sm" />
                    </div>
                  ))}
                  {result.detections.shodan.ports.length > 0 && (
                    <div className="p-3 bg-[#0f1520] rounded-lg border border-[#1e2d45]">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">🌐</span>
                        <p className="text-xs font-semibold text-slate-300">Shodan</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500">Open ports:</span>
                        {result.detections.shodan.ports.map((p) => (
                          <code key={p} className="text-[10px] px-1.5 py-0.5 bg-[#131c2e] rounded border border-[#1e2d45] text-cyan-400">{p}</code>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="cyber-card">
              <SectionHeader title="Related IOCs" subtitle={`${result.relatedIocs.length} associated indicators`} icon={ExternalLink} />
              <IOCTable iocs={result.relatedIocs.map((r) => ({ ...r, severity: 'high' }))} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

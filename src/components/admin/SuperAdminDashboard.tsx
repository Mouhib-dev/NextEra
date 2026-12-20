import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Clipboard, X } from 'lucide-react'
import type { Locale } from '../../pages/authContent'
import {
  clearDiagnosticEntries,
  getDiagnosticEntries,
  subscribeToDiagnostics,
  type DiagnosticEntry,
} from '../../utils/healthMonitor'
import { profileMockData } from '../../data/profileMockData'
import { supabase } from '../../lib/supabase'

export type BetaUser = {
  id: string
  name: string
  handle: string
  avatar: string
  isMerchant: boolean
}

export type ModerationReport = {
  id: string
  postId: string
  createdAt: string
}

type SuperAdminDashboardProps = {
  locale: Locale
  users: BetaUser[]
  coinBalances: Record<string, number>
  reports: ModerationReport[]
  requireVerifiedForRewards: boolean
  onCoinTopUp: (userId: string, amount: 100 | 500) => Promise<void>
  onRequireVerifiedForRewardsChange: (required: boolean) => void
  onResolveReport: (reportId: string, action: 'approve' | 'remove') => void
  onClose: () => void
}

type DashboardTab = 'health' | 'users' | 'moderation'

const copy = {
  EN: {
    title: 'Admin & AI Diagnostics',
    close: 'Close diagnostics',
    tabs: ['AI Health & Bug Report', 'Beta Users & Coins', 'Moderation & Crew'],
    healthy: 'Healthy',
    lag: 'Lag Detected',
    errors: 'Errors Found',
    emptyLogs: 'No runtime errors or slowdowns captured yet.',
    report: 'Generate & Copy AI Diagnostic Report',
    clear: 'Clear Local Logs',
    generated: 'Diagnostic report copied.',
    copyFailed: 'Clipboard access failed. The report is available below to copy manually.',
    localNote: 'Beta device reports are combined here. No diagnostics are sent to an AI service.',
    searchUsers: 'Search beta users and merchants',
    merchant: 'Merchant',
    betaUser: 'Beta user',
    balance: 'Balance',
    add100: 'Send Coins (+100)',
    add500: 'Send Coins (+500)',
    moderation: 'Reported posts and comments',
    noReports: 'No items are waiting for moderation.',
    approve: 'Approve',
    remove: 'Remove',
    agents: 'Modular crew readiness',
    coldStart: 'Cold-Start Content agent',
    autoModeration: 'Auto-Moderation agent',
    future: 'Toggle readiness for future agents. No AI agents are running yet.',
    reportedPost: 'Reported post',
    reportedComment: 'Reported comment',
    unknownPost: 'Post',
    diagnosticsTab: 'Health',
    usersTab: 'Users',
    moderationTab: 'Moderation',
    diagnostics: 'Captured diagnostics',
    page: 'Page',
    device: 'Device',
    viewport: 'Viewport',
    duration: 'Duration',
    userAgent: 'User agent',
    copyLabel: 'Generated report',
    requireVerifiedRewards: 'Require a Verified Badge for Creator Rewards',
    requireVerifiedRewardsDescription: 'When enabled, creators need an active 150-Coin (15 DT) badge to qualify.',
  },
  FR: {
    title: 'Administration et diagnostics IA',
    close: 'Fermer les diagnostics',
    tabs: ['Santé IA et rapport', 'Bêta et coins', 'Modération et équipe'],
    healthy: 'Sain',
    lag: 'Ralentissement détecté',
    errors: 'Erreurs détectées',
    emptyLogs: 'Aucune erreur ni lenteur détectée pour le moment.',
    report: 'Générer et copier le rapport de diagnostic IA',
    clear: 'Effacer les journaux locaux',
    generated: 'Rapport de diagnostic copié.',
    copyFailed: 'Accès au presse-papiers refusé. Copiez le rapport ci-dessous manuellement.',
    localNote: 'Les rapports des appareils bêta sont regroupés ici. Aucun diagnostic n’est envoyé à un service IA.',
    searchUsers: 'Rechercher des utilisateurs et vendeurs bêta',
    merchant: 'Vendeur',
    betaUser: 'Utilisateur bêta',
    balance: 'Solde',
    add100: 'Envoyer des coins (+100)',
    add500: 'Envoyer des coins (+500)',
    moderation: 'Publications et commentaires signalés',
    noReports: 'Aucun élément en attente de modération.',
    approve: 'Approuver',
    remove: 'Supprimer',
    agents: 'Préparation de l’équipe modulaire',
    coldStart: 'Agent de contenu Cold-Start',
    autoModeration: 'Agent de modération automatique',
    future: 'Activez la préparation des futurs agents. Aucun agent IA n’est encore actif.',
    reportedPost: 'Publication signalée',
    reportedComment: 'Commentaire signalé',
    unknownPost: 'Publication',
    diagnosticsTab: 'Santé',
    usersTab: 'Utilisateurs',
    moderationTab: 'Modération',
    diagnostics: 'Diagnostics capturés',
    page: 'Page',
    device: 'Appareil',
    viewport: 'Vue',
    duration: 'Durée',
    userAgent: 'Agent utilisateur',
    copyLabel: 'Rapport généré',
    requireVerifiedRewards: 'Exiger un badge vérifié pour les récompenses',
    requireVerifiedRewardsDescription: 'Si cette option est activée, le créateur doit avoir un badge actif (150 coins / 15 DT).',
  },
  AR: {
    title: 'الإدارة وتشخيصات الذكاء الاصطناعي',
    close: 'إغلاق التشخيصات',
    tabs: ['صحة النظام والتقرير', 'مستخدمو البيتا والعملات', 'الإشراف والفريق'],
    healthy: 'سليم',
    lag: 'تم رصد بطء',
    errors: 'تم رصد أخطاء',
    emptyLogs: 'لم يتم رصد أخطاء أو بطء حتى الآن.',
    report: 'إنشاء ونسخ تقرير تشخيصي بالذكاء الاصطناعي',
    clear: 'مسح السجلات المحلية',
    generated: 'تم نسخ تقرير التشخيص.',
    copyFailed: 'تعذر الوصول إلى الحافظة. يمكنك نسخ التقرير أدناه يدويًا.',
    localNote: 'تُجمع تقارير أجهزة البيتا هنا. لا تُرسل التشخيصات إلى خدمة ذكاء اصطناعي.',
    searchUsers: 'ابحث عن مستخدمي البيتا والتجار',
    merchant: 'تاجر',
    betaUser: 'مستخدم تجريبي',
    balance: 'الرصيد',
    add100: 'إرسال عملات (+100)',
    add500: 'إرسال عملات (+500)',
    moderation: 'المنشورات والتعليقات المبلّغ عنها',
    noReports: 'لا توجد عناصر بانتظار الإشراف.',
    approve: 'موافقة',
    remove: 'إزالة',
    agents: 'جاهزية الفريق المعياري',
    coldStart: 'وكيل محتوى Cold-Start',
    autoModeration: 'وكيل الإشراف التلقائي',
    future: 'فعّل جاهزية الوكلاء المستقبليين. لا توجد وكلاء ذكاء اصطناعي قيد التشغيل.',
    reportedPost: 'منشور مبلّغ عنه',
    reportedComment: 'تعليق مبلّغ عنه',
    unknownPost: 'منشور',
    diagnosticsTab: 'الصحة',
    usersTab: 'المستخدمون',
    moderationTab: 'الإشراف',
    diagnostics: 'التشخيصات الملتقطة',
    page: 'الصفحة',
    device: 'الجهاز',
    viewport: 'حجم العرض',
    duration: 'المدة',
    userAgent: 'معلومات المتصفح',
    copyLabel: 'التقرير المُنشأ',
    requireVerifiedRewards: 'اشتراط شارة التوثيق لمكافآت صانع المحتوى',
    requireVerifiedRewardsDescription: 'عند التفعيل، يلزم صانع المحتوى شارة نشطة (١٥٠ عملة / ١٥ د.ت).',
  },
} satisfies Record<Locale, Record<string, string | string[]>>

const panelClass = 'min-w-0 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 sm:p-4'
const buttonClass = 'inline-flex min-h-10 items-center justify-center rounded-lg border border-[var(--app-border)] px-3 text-xs font-semibold transition hover:border-[#3B82F6]/60 disabled:opacity-50'

export default function SuperAdminDashboard({
  locale,
  users,
  coinBalances,
  reports,
  requireVerifiedForRewards,
  onCoinTopUp,
  onRequireVerifiedForRewardsChange,
  onResolveReport,
  onClose,
}: SuperAdminDashboardProps) {
  const text = copy[locale]
  const tabLabels = text.tabs as string[]
  const [activeTab, setActiveTab] = useState<DashboardTab>('health')
  const [localDiagnostics, setLocalDiagnostics] = useState<DiagnosticEntry[]>(getDiagnosticEntries)
  const [remoteDiagnostics, setRemoteDiagnostics] = useState<DiagnosticEntry[]>([])
  const [remoteUsers, setRemoteUsers] = useState<BetaUser[] | null>(null)
  const [remoteBalances, setRemoteBalances] = useState<Record<string, number>>({})
  const [dataError, setDataError] = useState('')
  const [pendingGrant, setPendingGrant] = useState<string | null>(null)
  const fallbackUsers = useRef(users)
  const [search, setSearch] = useState('')
  const [reportText, setReportText] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [agents, setAgents] = useState({ coldStart: false, autoModeration: false })

  useEffect(() => subscribeToDiagnostics(setLocalDiagnostics), [])

  useEffect(() => {
    let active = true
    const loadAdminData = async () => {
      const fetchAllLogs = async () => {
        const allRows: Record<string, unknown>[] = []
        let offset = 0
        while (true) {
          const { data, error } = await supabase
            .from('diagnostic_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .range(offset, offset + 999)
          if (error) return { rows: null, error }
          const page = (data ?? []) as Record<string, unknown>[]
          allRows.push(...page)
          if (page.length < 1000) return { rows: allRows, error: null }
          offset += 1000
        }
      }
      const fetchAllProfiles = async () => {
        const allRows: Record<string, unknown>[] = []
        let offset = 0
        while (true) {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false })
            .range(offset, offset + 999)
          if (error) return { rows: null, error }
          const page = (data ?? []) as Record<string, unknown>[]
          allRows.push(...page)
          if (page.length < 1000) return { rows: allRows, error: null }
          offset += 1000
        }
      }
      const [logsResult, profilesResult] = await Promise.all([
        fetchAllLogs(),
        fetchAllProfiles(),
      ])
      if (!active) return
      if (logsResult.error) {
        console.error('Unable to load remote diagnostic logs.', logsResult.error)
        setDataError(logsResult.error.message)
      } else {
        setRemoteDiagnostics((logsResult.rows ?? []).flatMap((row) => {
          const kind = row.kind
          if (
            (typeof row.id !== 'string' && typeof row.id !== 'number') ||
            typeof row.message !== 'string' ||
            !['runtime-error', 'unhandled-rejection', 'slow-task', 'frame-drop', 'failed-action'].includes(String(kind))
          ) return []
          return [{
            id: String(row.id),
            timestamp: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
            severity: row.severity === 'error' ? 'error' as const : 'warning' as const,
            kind: kind as DiagnosticEntry['kind'],
            message: row.message,
            page: typeof row.page === 'string' ? row.page : 'Application',
            device: row.device === 'Mobile' ? 'Mobile' as const : 'Desktop' as const,
            viewport: typeof row.viewport === 'string' ? row.viewport : 'Unknown',
            userAgent: typeof row.user_agent === 'string' ? row.user_agent : 'Unknown',
            ...(typeof row.duration_ms === 'number' ? { durationMs: row.duration_ms } : {}),
          }]
        }))
      }

      if (profilesResult.error) {
        console.error('Unable to load beta user profiles.', profilesResult.error)
        setDataError((current) => [current, profilesResult.error.message].filter(Boolean).join(' · '))
      } else {
        const fallbackUsersById = new Map(fallbackUsers.current.map((user) => [user.id, user]))
        const balances: Record<string, number> = {}
        const profiles = (profilesResult.rows ?? []).flatMap((row) => {
          if (typeof row.id !== 'string') return []
          const fallback = fallbackUsersById.get(row.id)
          const username = typeof row.username === 'string' ? row.username : fallback?.handle ?? row.id
          const profileUser: BetaUser = {
            id: row.id,
            name: typeof row.full_name === 'string'
              ? row.full_name
              : typeof row.display_name === 'string'
                ? row.display_name
                : fallback?.name ?? username,
            handle: username,
            avatar: typeof row.avatar_url === 'string'
              ? row.avatar_url
              : typeof row.avatar === 'string'
                ? row.avatar
                : fallback?.avatar ?? profileMockData.avatar,
            isMerchant: row.is_business === true || row.is_merchant === true,
          }
          balances[row.id] = typeof row.coins === 'number' ? row.coins : 0
          return [profileUser]
        })
        setRemoteUsers(profiles)
        setRemoteBalances(balances)
      }
    }
    void loadAdminData()
    return () => {
      active = false
    }
  }, [])

  const diagnostics = useMemo(() => {
    const combined = new Map<string, DiagnosticEntry>()
    for (const entry of [...remoteDiagnostics, ...localDiagnostics]) {
      const key = [
        entry.timestamp,
        entry.kind,
        entry.message,
        entry.page,
        entry.userAgent,
        entry.durationMs ?? '',
      ].join('|')
      combined.set(key, entry)
    }
    return [...combined.values()].sort((left, right) =>
      new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime(),
    )
  }, [localDiagnostics, remoteDiagnostics])

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return (remoteUsers ?? users).filter((user) =>
      `${user.name} ${user.handle}`.toLocaleLowerCase().includes(query),
    )
  }, [remoteUsers, search, users])

  const healthStatus = diagnostics.some((entry) => entry.severity === 'error')
    ? text.errors as string
    : diagnostics.some((entry) => entry.kind === 'slow-task' || entry.kind === 'frame-drop')
      ? text.lag as string
      : text.healthy as string

  const buildReport = () => {
    const lastEntry = diagnostics.at(-1)
    const report = [
      '# Nextera Beta Diagnostic Report',
      '',
      `- Generated: ${new Date().toISOString()}`,
      `- Health: ${healthStatus}`,
      `- Device: ${lastEntry?.device ?? (window.innerWidth <= 768 ? 'Mobile' : 'Desktop')}`,
      `- Viewport: ${lastEntry?.viewport ?? `${window.innerWidth} × ${window.innerHeight}`}`,
      `- Page: ${lastEntry?.page ?? document.title}`,
      `- User agent: ${lastEntry?.userAgent ?? navigator.userAgent}`,
      '',
      `## Captured events (${diagnostics.length})`,
      ...(diagnostics.length
        ? diagnostics.map((entry) =>
            `- **${entry.timestamp} | ${entry.severity.toUpperCase()} | ${entry.kind}**` +
            ` — ${entry.message.replace(/\s+/g, ' ')} (page: ${entry.page}; device: ${entry.device}; viewport: ${entry.viewport}` +
            `${entry.durationMs === undefined ? '' : `; duration: ${entry.durationMs} ms`}; user agent: ${entry.userAgent})`,
          )
        : ['- No diagnostic events captured.']),
    ].join('\n')
    return report
  }

  const generateAndCopyReport = async () => {
    const report = buildReport()
    setReportText(report)
    setCopyStatus('')
    try {
      await navigator.clipboard.writeText(report)
      setCopyStatus(text.generated as string)
    } catch {
      setCopyStatus(text.copyFailed as string)
    }
  }

  const grantCoins = async (userId: string, amount: 100 | 500) => {
    setPendingGrant(userId)
    setDataError('')
    try {
      await onCoinTopUp(userId, amount)
      setRemoteBalances((current) => ({
        ...current,
        [userId]: (current[userId] ?? coinBalances[userId] ?? 0) + amount,
      }))
    } catch (error) {
      console.error('Unable to grant beta user coins.', error)
      setDataError(error instanceof Error ? error.message : String(error))
    } finally {
      setPendingGrant(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex w-full max-w-full items-stretch justify-center overflow-x-clip bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        aria-labelledby="admin-diagnostics-title"
        aria-modal="true"
        className="flex h-full max-h-[100dvh] w-full min-w-0 max-w-5xl flex-col overflow-hidden border border-[var(--app-border)] bg-[var(--app-background)] shadow-2xl sm:h-[min(90dvh,900px)] sm:rounded-2xl"
        dir={locale === 'AR' ? 'rtl' : 'ltr'}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="flex min-w-0 items-center justify-between gap-2 border-b border-[var(--app-border)] px-3 py-3 sm:px-5">
          <h2 className="min-w-0 text-base font-bold sm:text-lg" id="admin-diagnostics-title">{text.title}</h2>
          <button aria-label={text.close} className="grid size-10 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>

        <nav aria-label={text.title} className="flex min-w-0 shrink-0 gap-1 overflow-x-auto border-b border-[var(--app-border)] p-2 sm:gap-2 sm:px-4">
          {([
            ['health', tabLabels[0]],
            ['users', tabLabels[1]],
            ['moderation', tabLabels[2]],
          ] as const).map(([tab, label]) => (
            <button
              aria-current={activeTab === tab ? 'page' : undefined}
              className={`min-h-10 shrink-0 rounded-lg px-3 text-xs font-semibold transition sm:px-4 sm:text-sm ${activeTab === tab ? 'bg-[#3B82F6] text-white' : 'text-[var(--app-muted)] hover:bg-[var(--app-surface)]'}`}
              key={tab}
              onClick={() => setActiveTab(tab)}
              type="button"
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-clip p-3 sm:p-5">
          {dataError && (
            <p className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-400" role="alert">
              {dataError}
            </p>
          )}
          {activeTab === 'health' && (
            <div className="space-y-4">
              <section className={panelClass}>
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--app-muted)]">{text.diagnostics}</p>
                    <p className="mt-1 text-lg font-bold">{healthStatus}</p>
                  </div>
                  <span className="rounded-full border border-[var(--app-border)] px-3 py-1 text-xs">{diagnostics.length} events</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-[var(--app-muted)]">{text.localNote}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="min-h-10 rounded-lg bg-[#3B82F6] px-3 text-xs font-semibold text-white transition hover:bg-blue-500 sm:px-4" onClick={() => void generateAndCopyReport()} type="button">
                    <Clipboard className="mr-1.5 inline" size={14} />
                    {text.report}
                  </button>
                  <button className={buttonClass} onClick={clearDiagnosticEntries} type="button">{text.clear}</button>
                </div>
                {copyStatus && <p className="mt-3 text-xs text-[var(--app-muted)]" role="status">{copyStatus}</p>}
                {reportText && (
                  <label className="mt-3 block text-xs font-semibold">
                    {text.copyLabel}
                    <textarea className="mt-1.5 min-h-32 w-full resize-y rounded-lg border border-[var(--app-border)] bg-[var(--app-background)] p-3 font-mono text-[11px] font-normal" onFocus={(event) => event.currentTarget.select()} readOnly value={reportText} />
                  </label>
                )}
              </section>

              <section className={panelClass}>
                <label className="flex min-w-0 items-center justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{text.requireVerifiedRewards}</span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--app-muted)]">
                      {text.requireVerifiedRewardsDescription}
                    </span>
                  </span>
                  <input
                    aria-label={text.requireVerifiedRewards}
                    checked={requireVerifiedForRewards}
                    className="size-5 shrink-0 accent-[#3B82F6]"
                    onChange={(event) => onRequireVerifiedForRewardsChange(event.target.checked)}
                    type="checkbox"
                  />
                </label>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-bold">{text.diagnostics}</h3>
                {diagnostics.length ? diagnostics.slice().reverse().map((entry) => (
                  <DiagnosticCard entry={entry} key={entry.id} labels={text} />
                )) : (
                  <p className={`${panelClass} text-sm text-[var(--app-muted)]`}>{text.emptyLogs}</p>
                )}
              </section>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-3">
              <input
                aria-label={text.searchUsers}
                className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                onChange={(event) => setSearch(event.target.value)}
                placeholder={text.searchUsers}
                value={search}
              />
              {filteredUsers.map((user) => (
                <section className={`${panelClass} flex min-w-0 flex-wrap items-center gap-3`} key={user.id}>
                  <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={user.avatar} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-[var(--app-muted)]">@{user.handle} · {user.isMerchant ? text.merchant : text.betaUser}</p>
                    <p className="mt-1 text-xs text-[#3B82F6]">{text.balance}: {(remoteBalances[user.id] ?? coinBalances[user.id] ?? 0).toLocaleString()} Coins</p>
                  </div>
                  <div className="flex min-w-0 flex-wrap gap-2">
                    <button className={buttonClass} disabled={pendingGrant === user.id} onClick={() => void grantCoins(user.id, 100)} type="button">{text.add100}</button>
                    <button className={buttonClass} disabled={pendingGrant === user.id} onClick={() => void grantCoins(user.id, 500)} type="button">{text.add500}</button>
                  </div>
                </section>
              ))}
            </div>
          )}

          {activeTab === 'moderation' && (
            <div className="space-y-5">
              <section className="space-y-3">
                <h3 className="text-sm font-bold">{text.moderation}</h3>
                {reports.length ? reports.map((report) => (
                  <div className={`${panelClass} flex min-w-0 flex-wrap items-center gap-3`} key={report.id}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {report.postId.includes('-comment-') ? text.reportedComment : text.reportedPost} · {report.postId || text.unknownPost}
                      </p>
                      <p className="mt-1 text-xs text-[var(--app-muted)]">{new Date(report.createdAt).toLocaleString(locale)}</p>
                    </div>
                    <button className={buttonClass} onClick={() => onResolveReport(report.id, 'approve')} type="button"><Check className="mr-1" size={14} />{text.approve}</button>
                    <button className={buttonClass} onClick={() => onResolveReport(report.id, 'remove')} type="button"><X className="mr-1" size={14} />{text.remove}</button>
                  </div>
                )) : <p className={`${panelClass} text-sm text-[var(--app-muted)]`}>{text.noReports}</p>}
              </section>

              <section className={`${panelClass} space-y-3`}>
                <div>
                  <h3 className="text-sm font-bold">{text.agents}</h3>
                  <p className="mt-1 text-xs leading-5 text-[var(--app-muted)]">{text.future}</p>
                </div>
                {([
                  ['coldStart', text.coldStart],
                  ['autoModeration', text.autoModeration],
                ] as const).map(([key, label]) => (
                  <label className="flex min-h-11 items-center justify-between gap-3 border-t border-[var(--app-border)] pt-3 text-sm" key={key}>
                    <span>{label}</span>
                    <input
                      aria-label={label}
                      checked={agents[key]}
                      className="size-5 accent-[#3B82F6]"
                      onChange={(event) => setAgents((current) => ({ ...current, [key]: event.target.checked }))}
                      type="checkbox"
                    />
                  </label>
                ))}
              </section>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function DiagnosticCard({
  entry,
  labels,
}: {
  entry: DiagnosticEntry
  labels: Record<string, string | string[]>
}) {
  const messageLabels = labels as Record<string, string>
  return (
    <article className={panelClass}>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${entry.severity === 'error' ? 'bg-rose-500/10 text-rose-400' : 'bg-[#3B82F6]/10 text-[#3B82F6]'}`}>{entry.severity}</span>
        <span className="min-w-0 flex-1 break-all text-xs font-semibold">{entry.kind}</span>
        <time className="text-[10px] text-[var(--app-muted)]">{new Date(entry.timestamp).toLocaleString()}</time>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm">{entry.message}</p>
      <dl className="mt-3 grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 text-[10px] sm:grid-cols-3">
        <DiagnosticField label={messageLabels.page} value={entry.page} />
        <DiagnosticField label={messageLabels.device} value={entry.device} />
        <DiagnosticField label={messageLabels.viewport} value={entry.viewport} />
        {entry.durationMs !== undefined && <DiagnosticField label={messageLabels.duration} value={`${entry.durationMs} ms`} />}
        <DiagnosticField label={messageLabels.userAgent} value={entry.userAgent} />
      </dl>
    </article>
  )
}

function DiagnosticField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-semibold text-[var(--app-muted)]">{label}</dt>
      <dd className="mt-0.5 break-words">{value}</dd>
    </div>
  )
}

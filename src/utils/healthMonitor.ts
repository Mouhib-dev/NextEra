import { supabase } from '../lib/supabase'

export type DiagnosticSeverity = 'error' | 'warning' | 'info'
export type DiagnosticKind =
  | 'runtime-error'
  | 'unhandled-rejection'
  | 'slow-task'
  | 'frame-drop'
  | 'failed-action'

export type DiagnosticEntry = {
  id: string
  timestamp: string
  severity: DiagnosticSeverity
  kind: DiagnosticKind
  message: string
  page: string
  device: 'Mobile' | 'Desktop'
  viewport: string
  userAgent: string
  durationMs?: number
}

type DiagnosticListener = (entries: DiagnosticEntry[]) => void

const MAX_ENTRIES = 200
const SLOW_FRAME_THRESHOLD_MS = 800
let entries: DiagnosticEntry[] = []
let pageName = 'Application'
let listenersInstalled = false
const listeners = new Set<DiagnosticListener>()

const notifyListeners = () => {
  for (const listener of listeners) listener(entries)
}

const persistRemoteDiagnostic = async (entry: DiagnosticEntry) => {
  try {
    const { error } = await supabase.from('diagnostic_logs').insert({
      created_at: entry.timestamp,
      severity: entry.severity,
      kind: entry.kind,
      message: entry.message,
      page: entry.page,
      device: entry.device,
      viewport: entry.viewport,
      user_agent: entry.userAgent,
      duration_ms: entry.durationMs ?? null,
    })
    if (error) console.error('Unable to upload the diagnostic log to Supabase.', error)
  } catch (error) {
    console.error('Unable to upload the diagnostic log to Supabase.', error)
  }
}

export const setDiagnosticPageName = (name: string) => {
  pageName = name
}

export const recordDiagnostic = (
  kind: DiagnosticKind,
  message: string,
  severity: DiagnosticSeverity = kind === 'runtime-error' || kind === 'unhandled-rejection'
    ? 'error'
    : 'warning',
  durationMs?: number,
) => {
  if (typeof window === 'undefined') return

  const width = window.innerWidth
  const height = window.innerHeight
  const entry: DiagnosticEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    severity,
    kind,
    message: message.slice(0, 1000),
    page: pageName,
    device: width <= 768 ? 'Mobile' : 'Desktop',
    viewport: `${width} × ${height}`,
    userAgent: navigator.userAgent,
    ...(durationMs === undefined ? {} : { durationMs }),
  }

  entries = [...entries, entry].slice(-MAX_ENTRIES)
  notifyListeners()
  if (
    severity === 'error' ||
    ((kind === 'slow-task' || kind === 'frame-drop') && (durationMs ?? 0) > SLOW_FRAME_THRESHOLD_MS)
  ) {
    void persistRemoteDiagnostic(entry)
  }
}

export const getDiagnosticEntries = () => entries

export const clearDiagnosticEntries = () => {
  entries = []
  notifyListeners()
}

export const subscribeToDiagnostics = (listener: DiagnosticListener) => {
  listeners.add(listener)
  listener(entries)
  return () => {
    listeners.delete(listener)
  }
}

export const startHealthMonitor = () => {
  if (typeof window === 'undefined' || listenersInstalled) return () => undefined
  listenersInstalled = true

  const onError = (event: ErrorEvent) => {
    const message = event.error instanceof Error
      ? `${event.message}: ${event.error.message}`
      : event.message || 'Uncaught runtime error'
    const source = event.filename
      ? ` (${event.filename}:${event.lineno}:${event.colno})`
      : ''
    recordDiagnostic('runtime-error', `${message}${source}`)
  }
  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    const reason = event.reason instanceof Error
      ? `${event.reason.name}: ${event.reason.message}`
      : String(event.reason ?? 'Unhandled promise rejection')
    recordDiagnostic('unhandled-rejection', reason)
  }

  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onUnhandledRejection)

  let observer: PerformanceObserver | undefined
  if (
    typeof PerformanceObserver !== 'undefined' &&
    PerformanceObserver.supportedEntryTypes?.includes('longtask')
  ) {
    observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration > SLOW_FRAME_THRESHOLD_MS) {
          recordDiagnostic(
            'slow-task',
            'The main thread was blocked by a long task.',
            'warning',
            Math.round(entry.duration),
          )
        }
      }
    })
    observer.observe({ entryTypes: ['longtask'] })
  }

  let previousFrameTime: number | undefined
  let animationFrameId = 0
  const checkFrame = (timestamp: number) => {
    if (
      previousFrameTime !== undefined &&
      timestamp - previousFrameTime > SLOW_FRAME_THRESHOLD_MS
    ) {
      const duration = Math.round(timestamp - previousFrameTime)
      recordDiagnostic(
        'frame-drop',
        'A UI frame took longer than 800 ms to render.',
        'warning',
        duration,
      )
    }
    previousFrameTime = timestamp
    animationFrameId = window.requestAnimationFrame(checkFrame)
  }
  animationFrameId = window.requestAnimationFrame(checkFrame)

  return () => {
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onUnhandledRejection)
    observer?.disconnect()
    window.cancelAnimationFrame(animationFrameId)
    listenersInstalled = false
  }
}


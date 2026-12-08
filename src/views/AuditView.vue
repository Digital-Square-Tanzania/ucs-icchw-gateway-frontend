<template>
  <PageTitle heading="Audit" subtext="What manager accounts do, and a live view of the gateway process logs." />

  <nav class="mb-4 flex gap-2 border-b border-gray-200 pb-2 dark:border-ucs-800" aria-label="Audit sections">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      type="button"
      class="rounded-t-lg border-b-2 px-4 py-2 text-sm font-medium transition-colors"
      :class="activeTab === tab.id
        ? 'border-ucs-500 bg-ucs-50/80 text-ucs-700 dark:bg-ucs-900/60 dark:text-ucs-100'
        : 'border-transparent text-gray-600 hover:text-ucs-600 dark:text-gray-400'"
      @click="activeTab = tab.id">
      {{ tab.label }}
    </button>
  </nav>

  <section v-if="activeTab === 'activity'" class="space-y-4">
    <div class="grid gap-3 sm:grid-cols-3">
      <article v-for="card in summaryCards" :key="card.label" class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-ucs-800 dark:bg-ucs-900/40">
        <p class="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{{ card.label }}</p>
        <p class="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">{{ card.value }}</p>
      </article>
    </div>

    <form class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-ucs-800 dark:bg-ucs-900/40" @submit.prevent="load(1)">
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label class="block text-xs text-gray-600 dark:text-gray-300 md:col-span-2">
          Search
          <input
            v-model="filters.q"
            type="search"
            placeholder="Email, name, action, path, or result"
            class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900" />
        </label>
        <label class="block text-xs text-gray-600 dark:text-gray-300">
          Person
          <select v-model="filters.email" class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900">
            <option value="">Anyone</option>
            <option v-for="person in filterOptions.people" :key="person.email" :value="person.email">
              {{ person.name ? `${person.name} · ${person.email}` : person.email }}
            </option>
          </select>
        </label>
        <label class="block text-xs text-gray-600 dark:text-gray-300">
          Role
          <select v-model="filters.role" class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900">
            <option value="">All roles</option>
            <option v-for="role in filterOptions.roles" :key="role" :value="role">{{ role }}</option>
          </select>
        </label>
        <label class="block text-xs text-gray-600 dark:text-gray-300">
          Action
          <select v-model="filters.action" class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900">
            <option value="">All actions</option>
            <option v-for="action in filterOptions.actions" :key="action" :value="action">{{ action }}</option>
          </select>
        </label>
        <label class="block text-xs text-gray-600 dark:text-gray-300">
          Method
          <select v-model="filters.method" class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900">
            <option value="">Any method</option>
            <option v-for="method in filterOptions.methods" :key="method" :value="method">{{ method }}</option>
          </select>
        </label>
        <label class="block text-xs text-gray-600 dark:text-gray-300">
          Result
          <select v-model="filters.outcome" class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900">
            <option value="">Any result</option>
            <option value="success">Succeeded</option>
            <option value="failure">Failed</option>
          </select>
        </label>
        <label class="block text-xs text-gray-600 dark:text-gray-300">
          From
          <input v-model="filters.from" type="date" class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900" />
        </label>
        <label class="block text-xs text-gray-600 dark:text-gray-300">
          To
          <input v-model="filters.to" type="date" class="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900" />
        </label>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
          <input v-model="filters.hideReads" type="checkbox" class="rounded border-gray-300" />
          Hide page views
        </label>
        <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
          <input v-model="autoRefresh" type="checkbox" class="rounded border-gray-300" />
          Refresh every 20s
        </label>
        <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
          Rows
          <select v-model.number="filters.pageSize" class="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm dark:border-ucs-700 dark:bg-ucs-900">
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </label>
        <div class="ml-auto flex gap-2">
          <button type="button" class="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-ucs-700 dark:text-ucs-100 dark:hover:bg-ucs-950" @click="resetFilters">
            Clear
          </button>
          <button type="submit" class="rounded-lg bg-ucs-500 px-4 py-2 text-sm font-medium text-white hover:bg-ucs-600 disabled:opacity-50" :disabled="loading">
            {{ loading ? 'Loading…' : 'Apply' }}
          </button>
        </div>
      </div>
    </form>

    <p v-if="error" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{{ error }}</p>

    <div class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-ucs-800 dark:bg-ucs-900/40">
      <div class="overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-ucs-950 dark:text-gray-400">
            <tr>
              <th class="px-3 py-2 font-semibold">When</th>
              <th class="px-3 py-2 font-semibold">Email</th>
              <th class="px-3 py-2 font-semibold">Name</th>
              <th class="px-3 py-2 font-semibold">Role</th>
              <th class="px-3 py-2 font-semibold">Action</th>
              <th class="px-3 py-2 font-semibold">Result</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="row in items" :key="row.id">
              <tr
                class="cursor-pointer border-t border-gray-100 align-top hover:bg-ucs-50/60 dark:border-ucs-800 dark:hover:bg-ucs-950/50"
                @click="toggleRow(row.id)">
                <td class="whitespace-nowrap px-3 py-2 text-gray-600 dark:text-gray-300" :title="formatExact(row.createdAt)">{{ formatWhen(row.createdAt) }}</td>
                <td class="px-3 py-2 text-gray-900 dark:text-white">{{ row.email }}</td>
                <td class="px-3 py-2 text-gray-800 dark:text-gray-100">{{ row.name || '—' }}</td>
                <td class="px-3 py-2">
                  <span class="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-700 dark:bg-ucs-950 dark:text-ucs-100">{{ row.role || '—' }}</span>
                </td>
                <td class="px-3 py-2 font-medium text-gray-900 dark:text-white">{{ row.action }}</td>
                <td class="px-3 py-2">
                  <span class="mr-2 inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold" :class="statusClass(row.statusCode)">{{ row.statusCode }}</span>
                  <span class="text-gray-700 dark:text-gray-200">{{ row.result }}</span>
                </td>
              </tr>
              <tr v-if="openId === row.id" class="border-t border-gray-100 bg-gray-50/80 dark:border-ucs-800 dark:bg-ucs-950/40">
                <td colspan="6" class="px-3 py-3 text-xs text-gray-600 dark:text-gray-300">
                  <dl class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    <div><dt class="font-semibold text-gray-500">Method</dt><dd class="font-mono">{{ row.method }}</dd></div>
                    <div class="sm:col-span-2"><dt class="font-semibold text-gray-500">Path</dt><dd class="break-all font-mono">{{ row.path }}</dd></div>
                    <div><dt class="font-semibold text-gray-500">Duration</dt><dd>{{ row.durationMs == null ? '—' : `${row.durationMs} ms` }}</dd></div>
                    <div><dt class="font-semibold text-gray-500">IP</dt><dd class="font-mono">{{ row.ip || '—' }}</dd></div>
                    <div><dt class="font-semibold text-gray-500">When</dt><dd>{{ formatExact(row.createdAt) }}</dd></div>
                  </dl>
                </td>
              </tr>
            </template>
            <tr v-if="!loading && items.length === 0">
              <td colspan="6" class="px-3 py-10 text-center text-sm text-gray-500">
                No manager activity matches these filters. New requests are recorded from the time this audit log is running.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-3 py-2 text-xs text-gray-600 dark:border-ucs-800 dark:text-gray-300">
        <span>{{ pageLabel }}</span>
        <div class="flex gap-2">
          <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40 dark:border-ucs-700" :disabled="page <= 1 || loading" @click="load(page - 1)">Previous</button>
          <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 disabled:opacity-40 dark:border-ucs-700" :disabled="loading || page * pageSize >= total" @click="load(page + 1)">Next</button>
        </div>
      </div>
    </div>
  </section>

  <section v-else class="space-y-3">
    <div class="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-ucs-800 dark:bg-ucs-900/40">
      <label class="text-xs text-gray-600 dark:text-gray-300">
        Stream
        <select v-model="logSource" class="mt-1 block rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900" :disabled="logConnected">
          <option value="both">Out and error</option>
          <option value="out">Standard out</option>
          <option value="error">Errors</option>
        </select>
      </label>
      <label class="text-xs text-gray-600 dark:text-gray-300">
        Backlog
        <select v-model.number="logLines" class="mt-1 block rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900" :disabled="logConnected">
          <option :value="100">Last 100 lines</option>
          <option :value="200">Last 200 lines</option>
          <option :value="500">Last 500 lines</option>
        </select>
      </label>
      <label class="text-xs text-gray-600 dark:text-gray-300">
        Find
        <input v-model="logQuery" type="search" placeholder="Filter visible lines" class="mt-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-ucs-700 dark:bg-ucs-900" />
      </label>
      <label class="inline-flex items-center gap-2 pb-2 text-sm text-gray-700 dark:text-gray-200">
        <input v-model="stickToBottom" type="checkbox" />
        Follow latest
      </label>
      <div class="ml-auto flex gap-2 pb-0.5">
        <button type="button" class="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-ucs-700 dark:text-ucs-100" @click="clearLogs">Clear</button>
        <button
          type="button"
          class="rounded-lg px-4 py-2 text-sm font-medium text-white"
          :class="logConnected ? 'bg-red-600 hover:bg-red-700' : 'bg-ucs-500 hover:bg-ucs-600'"
          @click="logConnected ? stopLogs() : startLogs()">
          {{ logConnected ? 'Stop' : 'Start stream' }}
        </button>
      </div>
      <p class="w-full text-xs text-gray-500 dark:text-gray-400">
        {{ logStatus || 'Starts a tail of the ucs-gateway-backend logs, the same files `pm2 logs ucs-gateway-backend` reads.' }}
      </p>
    </div>

    <div
      ref="logBox"
      class="h-[32rem] overflow-auto rounded-xl bg-gray-950 p-3 font-mono text-xs leading-5 text-gray-100"
      @scroll="onLogScroll">
      <p v-if="visibleLogLines.length === 0" class="text-gray-500">No lines yet.</p>
      <p v-for="(line, index) in visibleLogLines" :key="`${line.id}-${index}`" :class="line.stream === 'error' ? 'text-red-300' : 'text-gray-100'">
        <span class="mr-2 text-gray-500">{{ line.stream }}</span>{{ line.line }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import PageTitle from '@/components/layout/PageTitle.vue'
import { useAuthStore } from '@/stores/auth'
import { accessTokenExpiresSoon, refreshAccessToken } from '@/utilities/sessionTokens'

type AuditRow = {
  id: string
  email: string
  name: string | null
  role: string | null
  method: string
  path: string
  action: string
  statusCode: number
  result: string
  ip: string | null
  durationMs: number | null
  createdAt: string
}

type PersonOption = { email: string; name: string | null; role: string | null }
type LogLine = { id: number; stream: string; line: string }

const auth = useAuthStore()
const tabs = [
  { id: 'activity', label: 'Activity' },
  { id: 'logs', label: 'Server logs' },
] as const
const activeTab = ref<(typeof tabs)[number]['id']>('activity')

const loading = ref(false)
const error = ref('')
const items = ref<AuditRow[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(25)
const openId = ref('')
const autoRefresh = ref(false)
const summary = ref({ total: 0, failures: 0, people: 0 })
const filterOptions = reactive({
  roles: ['UCS_DEVELOPER', 'MOH_ADMIN', 'MOH_USER', 'COUNCIL_COORDINATOR', 'FACILITY_PROVIDER'] as string[],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as string[],
  actions: [] as string[],
  people: [] as PersonOption[],
})
const filters = reactive({
  q: '',
  email: '',
  role: '',
  action: '',
  method: '',
  outcome: '',
  from: '',
  to: '',
  hideReads: false,
  pageSize: 25,
})

const summaryCards = computed(() => [
  { label: 'Events', value: summary.value.total.toLocaleString() },
  { label: 'Failures', value: summary.value.failures.toLocaleString() },
  { label: 'People', value: summary.value.people.toLocaleString() },
])
const pageLabel = computed(() => {
  if (!total.value) return '0 events'
  const start = (page.value - 1) * pageSize.value + 1
  const end = Math.min(total.value, page.value * pageSize.value)
  return `${start}–${end} of ${total.value.toLocaleString()}`
})

let refreshTimer: ReturnType<typeof setInterval> | undefined

function statusClass(code: number) {
  if (code >= 500) return 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'
  if (code >= 400) return 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
  return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
}

function formatExact(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function formatWhen(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const delta = Date.now() - date.getTime()
  const minutes = Math.round(delta / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return date.toLocaleString()
}

function toggleRow(id: string) {
  openId.value = openId.value === id ? '' : id
}

function resetFilters() {
  filters.q = ''
  filters.email = ''
  filters.role = ''
  filters.action = ''
  filters.method = ''
  filters.outcome = ''
  filters.from = ''
  filters.to = ''
  filters.hideReads = false
  void load(1)
}

async function loadFilters() {
  const response = await auth.apiClient.get<{ data?: { roles?: string[]; methods?: string[]; actions?: string[]; people?: PersonOption[] } }>('/audit/activity/filters')
  const data = response.data?.data
  if (!data) return
  if (data.roles?.length) filterOptions.roles = data.roles
  if (data.methods?.length) filterOptions.methods = data.methods
  filterOptions.actions = data.actions || []
  filterOptions.people = data.people || []
}

async function load(nextPage = page.value) {
  loading.value = true
  error.value = ''
  try {
    const response = await auth.apiClient.get<{
      data?: { items?: AuditRow[]; total?: number; page?: number; pageSize?: number; summary?: { total: number; failures: number; people: number } }
    }>('/audit/activity', {
      params: {
        page: nextPage,
        pageSize: filters.pageSize,
        q: filters.q.trim() || undefined,
        email: filters.email || undefined,
        role: filters.role || undefined,
        action: filters.action || undefined,
        method: filters.method || undefined,
        outcome: filters.outcome || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
        reads: filters.hideReads ? 'hide' : undefined,
      },
    })
    const data = response.data?.data
    items.value = data?.items || []
    total.value = data?.total || 0
    page.value = data?.page || nextPage
    pageSize.value = data?.pageSize || filters.pageSize
    summary.value = data?.summary || { total: total.value, failures: 0, people: 0 }
    if (openId.value && !items.value.some((row) => row.id === openId.value)) openId.value = ''
  } catch (cause) {
    const err = cause as { response?: { data?: { message?: string; payload?: { message?: string } } }; message?: string }
    error.value = err.response?.data?.message || err.response?.data?.payload?.message || err.message || 'Could not load audit activity'
  } finally {
    loading.value = false
  }
}

const logSource = ref<'both' | 'out' | 'error'>('both')
const logLines = ref(200)
const logQuery = ref('')
const logConnected = ref(false)
const logStatus = ref('')
const stickToBottom = ref(true)
const logBox = ref<HTMLElement | null>(null)
const logBuffer = ref<LogLine[]>([])
let logAbort: AbortController | null = null
let logSeq = 0
let scrollingProgrammatically = false

const visibleLogLines = computed(() => {
  const query = logQuery.value.trim().toLowerCase()
  if (!query) return logBuffer.value
  return logBuffer.value.filter((line) => line.line.toLowerCase().includes(query) || line.stream.includes(query))
})

function clearLogs() {
  logBuffer.value = []
}

function onLogScroll() {
  if (scrollingProgrammatically) return
  const box = logBox.value
  if (!box) return
  const distance = box.scrollHeight - box.scrollTop - box.clientHeight
  stickToBottom.value = distance < 48
}

async function scrollLogs() {
  if (!stickToBottom.value) return
  await nextTick()
  const box = logBox.value
  if (!box) return
  scrollingProgrammatically = true
  box.scrollTop = box.scrollHeight
  requestAnimationFrame(() => {
    scrollingProgrammatically = false
  })
}

function pushLog(stream: string, line: string) {
  logSeq += 1
  logBuffer.value.push({ id: logSeq, stream, line })
  if (logBuffer.value.length > 2000) logBuffer.value.splice(0, logBuffer.value.length - 2000)
  void scrollLogs()
}

async function authHeader() {
  let token = localStorage.getItem('accessToken') || ''
  if (token && accessTokenExpiresSoon(token)) token = (await refreshAccessToken()) || token
  return token
}

async function startLogs() {
  stopLogs()
  const token = await authHeader()
  if (!token) {
    logStatus.value = 'Sign in again to stream server logs.'
    return
  }
  const base = String(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
  const params = new URLSearchParams({ source: logSource.value, lines: String(logLines.value) })
  logAbort = new AbortController()
  logConnected.value = true
  logStatus.value = 'Connecting…'
  try {
    const response = await fetch(`${base}/audit/server-logs/stream?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: logAbort.signal,
    })
    if (!response.ok || !response.body) {
      logConnected.value = false
      logStatus.value = response.status === 403 ? 'You do not have access to server logs.' : `Log stream failed (${response.status}).`
      return
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      buffer += decoder.decode(chunk.value, { stream: true })
      const frames = buffer.split('\n\n')
      buffer = frames.pop() ?? ''
      for (const frame of frames) {
        if (!frame || frame.startsWith(':')) continue
        const eventName = frame.split('\n').find((line) => line.startsWith('event:'))?.slice(6).trim() || 'message'
        const data = frame.split('\n').filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trim()).join('\n')
        if (!data) continue
        const payload = JSON.parse(data) as { stream?: string; line?: string; message?: string }
        if (eventName === 'line' && payload.line) pushLog(payload.stream || 'out', payload.line)
        if (eventName === 'status' && payload.message) logStatus.value = payload.message
      }
    }
  } catch (cause) {
    if ((cause as { name?: string }).name !== 'AbortError') {
      logStatus.value = 'The log stream stopped.'
    }
  } finally {
    logConnected.value = false
  }
}

function stopLogs() {
  logAbort?.abort()
  logAbort = null
  logConnected.value = false
}

watch(autoRefresh, (enabled) => {
  if (refreshTimer) clearInterval(refreshTimer)
  if (enabled) refreshTimer = setInterval(() => void load(page.value), 20000)
})

watch(stickToBottom, (stick) => {
  if (stick) void scrollLogs()
})

onMounted(() => {
  void loadFilters()
  void load(1)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
  stopLogs()
})
</script>

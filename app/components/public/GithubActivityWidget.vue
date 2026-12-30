<script setup lang="ts">
import {
  Activity,
  CalendarCheck2,
  CircleDot,
  ExternalLink,
  Eye,
  Flame,
  GitCommitHorizontal,
  GitPullRequest,
  Trophy,
} from '@lucide/vue'
import type { GithubActivitySnapshot, GithubContributionDay } from '~/data/types'

withDefaults(
  defineProps<{
    id?: string
    index?: string
    kicker?: string
    title?: string
    subtitle?: string
  }>(),
  {
    id: 'activity',
    index: '04',
    kicker: 'GITHUB ACTIVITY',
    title: 'Engineering Consistency',
    subtitle: 'Static anonymized snapshot refreshed daily via GitHub Actions — zero runtime API or database calls.',
  },
)

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const DAY_LABELS = [
  { full: 'Sunday', short: 'Sun', visible: false },
  { full: 'Monday', short: 'Mon', visible: true },
  { full: 'Tuesday', short: 'Tue', visible: false },
  { full: 'Wednesday', short: 'Wed', visible: true },
  { full: 'Thursday', short: 'Thu', visible: false },
  { full: 'Friday', short: 'Fri', visible: true },
  { full: 'Saturday', short: 'Sat', visible: false },
] as const
const DOMAIN_COLORS = ['#8fb39a', '#d8a657', '#6c9bd2', '#d47b6a', '#a98fd3', '#67b0a8'] as const

const tooltipDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const rangeDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const snapshot = ref<GithubActivitySnapshot | null>(null)
const loadFailed = ref(false)

const tooltipId = useId()
const graphCardRef = ref<HTMLElement | null>(null)
const tableScrollRef = ref<HTMLElement | null>(null)
const tooltipRef = ref<HTMLElement | null>(null)
const cellButtons = new Map<string, HTMLButtonElement>()

const activeDay = ref<GithubContributionDay | null>(null)
const focusedDate = ref<string | null>(null)
const tooltipStyle = ref<Record<string, string>>({})
let hideTimer: ReturnType<typeof setTimeout> | null = null
let activeTriggerEl: HTMLButtonElement | null = null

function parseUtcDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00Z`)
}

function formatContributionSummary(day: GithubContributionDay): { strong: string; dateLabel: string } {
  const strong = day.count === 0
    ? 'No contributions'
    : `${day.count.toLocaleString()} ${day.count === 1 ? 'contribution' : 'contributions'}`
  const parsed = parseUtcDate(day.date)
  const dateLabel = Number.isNaN(parsed.getTime()) ? day.date : tooltipDateFormatter.format(parsed)
  return { strong, dateLabel }
}

function getCellAriaLabel(day: GithubContributionDay): string {
  const { strong, dateLabel } = formatContributionSummary(day)
  return `${strong} on ${dateLabel}`
}

const sortedDays = computed<GithubContributionDay[]>(() => {
  const days = snapshot.value?.daily_contributions ?? []
  return [...days].sort((a, b) => a.date.localeCompare(b.date))
})

const calendarWeeks = computed<(GithubContributionDay | null)[][]>(() => {
  const days = sortedDays.value
  if (days.length === 0) return []

  const first = days[0]!
  const firstWeekday = parseUtcDate(first.date).getUTCDay()
  const padded: (GithubContributionDay | null)[] = Array.from({ length: firstWeekday }, () => null)

  for (const day of days) {
    padded.push(day)
  }

  const remainder = padded.length % 7
  if (remainder !== 0) {
    for (let i = 0; i < 7 - remainder; i += 1) {
      padded.push(null)
    }
  }

  const weeks: (GithubContributionDay | null)[][] = []
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7))
  }

  return weeks.slice(-53)
})

interface CalendarCell {
  key: string
  day: GithubContributionDay | null
  col: number
  row: number
}

const calendarRows = computed<{ dayMeta: (typeof DAY_LABELS)[number]; rowIndex: number; cells: CalendarCell[] }[]>(() => {
  const weeks = calendarWeeks.value
  return DAY_LABELS.map((dayMeta, rowIndex) => ({
    dayMeta,
    rowIndex,
    cells: weeks.map((week, colIndex) => {
      const day = week[rowIndex] ?? null
      return {
        key: day ? day.date : `empty-${colIndex}-${rowIndex}`,
        day,
        col: colIndex,
        row: rowIndex,
      }
    }),
  }))
})

interface MonthSpan {
  key: string
  label: string
  span: number
}

const monthSpans = computed<MonthSpan[]>(() => {
  const weeks = calendarWeeks.value
  if (weeks.length === 0) return []

  const spans: MonthSpan[] = []
  for (const week of weeks) {
    const firstOfMonthDay = week.find((d) => d && d.date.endsWith('-01'))
    const referenceDay = firstOfMonthDay ?? week.find((d) => d !== null)
    if (!referenceDay) continue

    const monthKey = referenceDay.date.slice(0, 7)
    const monthIndex = Number(referenceDay.date.slice(5, 7)) - 1
    const label = SHORT_MONTHS[monthIndex] ?? ''
    const prev = spans[spans.length - 1]

    if (prev && prev.key === monthKey) {
      prev.span += 1
    } else {
      spans.push({ key: monthKey, label, span: 1 })
    }
  }

  if (spans.length > 1) {
    const first = spans[0]
    const last = spans[spans.length - 1]
    if (first && first.span < 2) first.label = ''
    if (last && last.span < 2) last.label = ''
  }

  return spans
})

const defaultFocusDate = computed<string | null>(() => {
  const weeks = calendarWeeks.value
  for (let c = weeks.length - 1; c >= 0; c -= 1) {
    const week = weeks[c]
    if (!week) continue
    for (let r = week.length - 1; r >= 0; r -= 1) {
      const day = week[r]
      if (day) return day.date
    }
  }
  return null
})

const activeTabDate = computed<string | null>(() => focusedDate.value ?? defaultFocusDate.value)

const dateRangeLabel = computed(() => {
  const days = sortedDays.value
  if (days.length === 0) return ''
  const start = parseUtcDate(days[0]!.date)
  const end = parseUtcDate(days[days.length - 1]!.date)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return ''
  return `${rangeDateFormatter.format(start)} – ${rangeDateFormatter.format(end)}`
})

const activePercent = computed(() => {
  const ratio = snapshot.value?.summary.active_days_ratio ?? 0
  return `${Math.round(ratio * 100)}%`
})

const formattedUpdated = computed(() => {
  const raw = snapshot.value?.last_updated
  if (!raw) return '—'
  const date = new Date(raw)
  return Number.isNaN(date.getTime())
    ? raw
    : date.toISOString().slice(0, 10)
})

const profileUrl = computed(() => {
  const username = snapshot.value?.username
  return username ? `https://github.com/${encodeURIComponent(username)}` : 'https://github.com'
})

const domainSegments = computed(() => {
  const items = snapshot.value?.domain_distribution ?? []
  return items.map((item, idx) => ({
    ...item,
    width: Math.min(100, Math.max(0, item.percentage)),
    color: DOMAIN_COLORS[idx % DOMAIN_COLORS.length] ?? '#8fb39a',
  }))
})

const activityRows = computed(() => {
  const breakdown = snapshot.value?.activity_breakdown
  if (!breakdown) return []
  const total =
    breakdown.commits +
    breakdown.pull_requests +
    breakdown.issues +
    breakdown.code_reviews

  const entries = [
    { key: 'commits', label: 'Commits', count: breakdown.commits, icon: GitCommitHorizontal },
    { key: 'pull_requests', label: 'Pull Requests', count: breakdown.pull_requests, icon: GitPullRequest },
    { key: 'issues', label: 'Issues', count: breakdown.issues, icon: CircleDot },
    { key: 'code_reviews', label: 'Code Reviews', count: breakdown.code_reviews, icon: Eye },
  ]

  return entries.map((entry) => ({
    ...entry,
    share: total > 0 ? Math.round((entry.count / total) * 100) : 0,
  }))
})

const tooltipContent = computed(() => {
  if (!activeDay.value) return null
  return formatContributionSummary(activeDay.value)
})

function setCellButtonRef(date: string, el: unknown) {
  if (el instanceof HTMLButtonElement) {
    cellButtons.set(date, el)
  } else {
    cellButtons.delete(date)
  }
}

function clearHideTimer() {
  if (hideTimer !== null) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

function scheduleHideTooltip() {
  clearHideTimer()
  hideTimer = setTimeout(() => {
    activeDay.value = null
    activeTriggerEl = null
  }, 60)
}

function hideTooltipImmediate() {
  clearHideTimer()
  activeDay.value = null
  activeTriggerEl = null
}

async function positionTooltip(trigger: HTMLButtonElement) {
  const card = graphCardRef.value
  if (!card) return

  const cardRect = card.getBoundingClientRect()
  const cellRect = trigger.getBoundingClientRect()
  const anchorX = cellRect.left - cardRect.left + cellRect.width / 2
  const anchorY = cellRect.top - cardRect.top

  tooltipStyle.value = {
    left: `${anchorX}px`,
    top: `${anchorY - 8}px`,
    '--caret-shift': '0px',
  }

  await nextTick()
  const tip = tooltipRef.value
  if (!tip || activeTriggerEl !== trigger) return

  const currentCardRect = card.getBoundingClientRect()
  const halfWidth = tip.offsetWidth / 2
  const edgePad = 8
  const minLeft = halfWidth + edgePad
  const maxLeft = Math.max(minLeft, currentCardRect.width - halfWidth - edgePad)
  const clampedLeft = Math.min(Math.max(anchorX, minLeft), maxLeft)
  const caretShift = anchorX - clampedLeft

  tooltipStyle.value = {
    left: `${clampedLeft}px`,
    top: `${anchorY - 8}px`,
    '--caret-shift': `${caretShift}px`,
  }
}

function showTooltipForDay(day: GithubContributionDay, event: Event) {
  const target = event.currentTarget
  if (!(target instanceof HTMLButtonElement)) return
  clearHideTimer()
  activeDay.value = day
  activeTriggerEl = target
  positionTooltip(target)
}

function handleCellFocus(day: GithubContributionDay, event: FocusEvent) {
  focusedDate.value = day.date
  showTooltipForDay(day, event)
}

function handleCellBlur() {
  scheduleHideTooltip()
}

function handleCellClick(day: GithubContributionDay, event: MouseEvent) {
  focusedDate.value = day.date
  showTooltipForDay(day, event)
}

function handleGridKeydown(event: KeyboardEvent, col: number, row: number) {
  if (event.key === 'Escape') {
    if (activeDay.value) {
      event.stopPropagation()
      hideTooltipImmediate()
    }
    return
  }

  let dCol = 0
  let dRow = 0
  if (event.key === 'ArrowLeft') dCol = -1
  else if (event.key === 'ArrowRight') dCol = 1
  else if (event.key === 'ArrowUp') dRow = -1
  else if (event.key === 'ArrowDown') dRow = 1
  else return

  event.preventDefault()
  const weeks = calendarWeeks.value
  let nextCol = col + dCol
  let nextRow = row + dRow

  while (nextCol >= 0 && nextCol < weeks.length && nextRow >= 0 && nextRow < 7) {
    const candidate = weeks[nextCol]?.[nextRow] ?? null
    if (candidate) {
      focusedDate.value = candidate.date
      const targetBtn = cellButtons.get(candidate.date)
      targetBtn?.focus()
      return
    }
    nextCol += dCol
    nextRow += dRow
  }
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && activeDay.value) {
    hideTooltipImmediate()
  }
}

watch(activeDay, (val) => {
  if (typeof document === 'undefined') return
  if (val) {
    document.addEventListener('keydown', onGlobalKeydown)
  } else {
    document.removeEventListener('keydown', onGlobalKeydown)
  }
})

onMounted(async () => {
  try {
    const res = await fetch('/data/github-activity.json', { cache: 'default' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    snapshot.value = (await res.json()) as GithubActivitySnapshot
  } catch {
    loadFailed.value = true
  }
})

onBeforeUnmount(() => {
  clearHideTimer()
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', onGlobalKeydown)
  }
})
</script>

<template>
  <section :id="id" class="section activity-section" :aria-labelledby="`${id}-heading`">
    <div class="section-header">
      <div>
        <p class="section-kicker">
          <span class="section-kicker-index">{{ index }}</span>
          <span>{{ kicker }}</span>
        </p>
        <h2 :id="`${id}-heading`" class="section-title">{{ title }}</h2>
        <p class="section-subtitle">{{ subtitle }}</p>
      </div>

      <p v-if="snapshot" class="activity-meta">
        <a
          :href="profileUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="activity-profile-link"
        >
          <span>@{{ snapshot.username }}</span>
          <ExternalLink :size="12" aria-hidden="true" />
        </a>
        <span aria-hidden="true">·</span>
        <span>Updated {{ formattedUpdated }}</span>
      </p>
    </div>

    <div v-if="loadFailed" class="activity-fallback">
      <p>GitHub activity snapshot is temporarily unavailable. Check back after the next scheduled sync.</p>
    </div>

    <div v-else-if="!snapshot" class="activity-fallback">
      <p>Loading static activity snapshot…</p>
    </div>

    <div v-else class="activity-panel">
      <!-- Hero GitHub Contribution Graph -->
      <div class="gh-graph-section">
        <div class="gh-graph-header">
          <h3 class="gh-headline">
            {{ snapshot.summary.total_contributions_last_365d.toLocaleString() }} contributions in the last year
          </h3>
          <span v-if="dateRangeLabel" class="gh-range">{{ dateRangeLabel }}</span>
        </div>

        <div
          ref="graphCardRef"
          class="gh-graph-card"
          @mouseleave="scheduleHideTooltip"
        >
          <div
            ref="tableScrollRef"
            class="gh-table-scroll"
            @scroll.passive="hideTooltipImmediate"
          >
            <table
              class="gh-calendar-table"
              :aria-label="`GitHub contribution calendar for ${snapshot.username} over the last year`"
            >
              <thead>
                <tr>
                  <td class="gh-day-col-head" aria-hidden="true"></td>
                  <th
                    v-for="month in monthSpans"
                    :key="month.key"
                    :colspan="month.span"
                    scope="col"
                    class="gh-month-label"
                  >
                    {{ month.label }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in calendarRows" :key="row.rowIndex">
                  <th scope="row" class="gh-day-label">
                    <span v-if="row.dayMeta.visible" aria-hidden="true">{{ row.dayMeta.short }}</span>
                    <span class="sr-only">{{ row.dayMeta.full }}</span>
                  </th>
                  <template v-for="cell in row.cells" :key="cell.key">
                    <td v-if="cell.day" class="gh-cell-td">
                      <button
                        :ref="(el) => setCellButtonRef(cell.day!.date, el)"
                        type="button"
                        class="gh-cell"
                        :class="`level-${cell.day.level}`"
                        :tabindex="cell.day.date === activeTabDate ? 0 : -1"
                        :aria-label="getCellAriaLabel(cell.day)"
                        :aria-describedby="activeDay?.date === cell.day.date ? tooltipId : undefined"
                        @mouseenter="showTooltipForDay(cell.day, $event)"
                        @focus="handleCellFocus(cell.day, $event)"
                        @blur="handleCellBlur"
                        @click="handleCellClick(cell.day, $event)"
                        @keydown="handleGridKeydown($event, cell.col, cell.row)"
                      ></button>
                    </td>
                    <td v-else class="gh-cell-empty" aria-hidden="true"></td>
                  </template>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="gh-graph-footer">
            <p class="gh-footer-note">
              Aggregated from public &amp; anonymized private repositories.
              <span v-if="snapshot.is_fallback_seed"> Showing initial baseline seed until the first scheduled GitHub Actions sync runs.</span>
            </p>
            <div class="gh-legend" aria-hidden="true">
              <span>Less</span>
              <span class="gh-legend-cell level-0"></span>
              <span class="gh-legend-cell level-1"></span>
              <span class="gh-legend-cell level-2"></span>
              <span class="gh-legend-cell level-3"></span>
              <span class="gh-legend-cell level-4"></span>
              <span>More</span>
            </div>
          </div>

          <div
            v-if="activeDay && tooltipContent"
            :id="tooltipId"
            ref="tooltipRef"
            role="tooltip"
            class="gh-tooltip"
            :style="tooltipStyle"
            @mouseenter="clearHideTimer"
            @mouseleave="scheduleHideTooltip"
          >
            <strong>{{ tooltipContent.strong }}</strong> on {{ tooltipContent.dateLabel }}
          </div>
        </div>
      </div>

      <!-- KPI Strip -->
      <dl class="kpi-grid">
        <div class="kpi-card">
          <dt>
            <Activity :size="13" class="kpi-icon" aria-hidden="true" />
            <span>Contributions (365d)</span>
          </dt>
          <dd>{{ snapshot.summary.total_contributions_last_365d.toLocaleString() }}</dd>
        </div>
        <div class="kpi-card">
          <dt>
            <Flame :size="13" class="kpi-icon" aria-hidden="true" />
            <span>Current Streak</span>
          </dt>
          <dd>{{ snapshot.summary.current_streak_days }}d</dd>
        </div>
        <div class="kpi-card">
          <dt>
            <Trophy :size="13" class="kpi-icon" aria-hidden="true" />
            <span>Longest Streak</span>
          </dt>
          <dd>{{ snapshot.summary.longest_streak_days }}d</dd>
        </div>
        <div class="kpi-card">
          <dt>
            <CalendarCheck2 :size="13" class="kpi-icon" aria-hidden="true" />
            <span>Active Days</span>
          </dt>
          <dd>{{ activePercent }}</dd>
        </div>
      </dl>

      <!-- GitHub-Style Breakdown Cards -->
      <div class="breakdown-grid">
        <div class="breakdown-card">
          <h3 class="mini-heading">Domain Focus</h3>
          <div class="gh-segmented-bar" aria-hidden="true">
            <span
              v-for="item in domainSegments"
              :key="item.category"
              class="gh-segment"
              :style="{ width: `${item.width}%`, backgroundColor: item.color }"
            ></span>
          </div>
          <ul class="domain-legend">
            <li v-for="item in domainSegments" :key="item.category" class="domain-legend-item">
              <span class="domain-dot" :style="{ backgroundColor: item.color }" aria-hidden="true"></span>
              <span class="domain-name">{{ item.category }}</span>
              <span class="domain-pct">{{ item.percentage }}%</span>
            </li>
          </ul>
        </div>

        <div class="breakdown-card">
          <h3 class="mini-heading">Activity Breakdown</h3>
          <ul class="type-list">
            <li v-for="item in activityRows" :key="item.key" class="type-row">
              <div class="type-row-head">
                <span class="type-label">
                  <component :is="item.icon" :size="14" class="type-icon" aria-hidden="true" />
                  <span>{{ item.label }}</span>
                </span>
                <span class="type-values">
                  <strong>{{ item.count.toLocaleString() }}</strong>
                  <span class="type-share">{{ item.share }}%</span>
                </span>
              </div>
              <div class="type-bar-track" aria-hidden="true">
                <div class="type-bar-fill" :style="{ width: `${item.share}%` }"></div>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.activity-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--text-muted);
}

.activity-profile-link {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  color: var(--text-primary);
  transition: color 0.16s var(--ease-out);
}

.activity-profile-link:hover {
  color: var(--accent);
}

.activity-fallback {
  padding: 1.75rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.activity-panel {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

/* GitHub Contribution Graph Hero */
.gh-graph-section {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.gh-graph-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.gh-headline {
  font-family: var(--font-body);
  font-size: 1rem;
  font-weight: 400;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.gh-range {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--text-muted);
}

.gh-graph-card {
  --cell-size: 13px;
  position: relative;
  padding: 1.1rem 1.25rem 0.95rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.gh-table-scroll {
  overflow-x: auto;
  overflow-y: hidden;
  padding: 2px 2px 4px;
  scrollbar-width: thin;
  scrollbar-color: #2c2b28 transparent;
}

.gh-calendar-table {
  border-collapse: separate;
  border-spacing: 3px;
  margin: 0 auto;
  width: max-content;
}

.gh-day-col-head {
  width: 30px;
  padding: 0;
}

.gh-month-label {
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 400;
  line-height: 1;
  color: var(--text-secondary);
  text-align: left;
  padding: 0 0 6px;
  white-space: nowrap;
}

.gh-day-label {
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 400;
  line-height: 1;
  color: var(--text-secondary);
  text-align: left;
  padding: 0 8px 0 0;
  height: var(--cell-size);
  white-space: nowrap;
  vertical-align: middle;
}

.gh-cell-td,
.gh-cell-empty {
  padding: 0;
  width: var(--cell-size);
  height: var(--cell-size);
  line-height: 0;
}

.gh-cell {
  display: block;
  width: var(--cell-size);
  height: var(--cell-size);
  padding: 0;
  border: 0;
  border-radius: 2px;
  outline: 1px solid rgba(242, 240, 234, 0.06);
  outline-offset: -1px;
  cursor: pointer;
  position: relative;
}

.gh-cell:hover,
.gh-cell:focus-visible {
  outline: 1.5px solid var(--text-primary);
  outline-offset: 1px;
  z-index: 2;
}

.level-0 { background-color: #1f1f1c; }
.level-1 { background-color: rgba(143, 179, 154, 0.28); }
.level-2 { background-color: rgba(143, 179, 154, 0.5); }
.level-3 { background-color: rgba(143, 179, 154, 0.75); }
.level-4 { background-color: #8fb39a; }

.gh-graph-footer {
  margin-top: 0.7rem;
  padding-inline: 2px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.25rem;
  flex-wrap: wrap;
}

.gh-footer-note {
  font-family: var(--font-body);
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--text-muted);
}

.gh-legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--font-body);
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-left: auto;
}

.gh-legend > span:first-child {
  margin-right: 2px;
}

.gh-legend > span:last-child {
  margin-left: 2px;
}

.gh-legend-cell {
  width: 11px;
  height: 11px;
  border-radius: 2px;
  display: inline-block;
  outline: 1px solid rgba(242, 240, 234, 0.06);
  outline-offset: -1px;
}

/* Instant Shared Tooltip (placed outside scroll wrapper to prevent clipping) */
.gh-tooltip {
  position: absolute;
  transform: translate(-50%, -100%);
  z-index: 20;
  padding: 6px 10px;
  border-radius: 6px;
  background-color: var(--bg-elevated);
  border: 1px solid var(--border-medium);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: 12px;
  line-height: 1.35;
  white-space: nowrap;
  box-shadow: var(--shadow-sidebar);
}

.gh-tooltip strong {
  font-weight: 600;
  color: var(--text-primary);
}

.gh-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: calc(50% + var(--caret-shift, 0px));
  transform: translateX(-50%);
  border: 5px solid transparent;
  border-top-color: var(--bg-elevated);
}

/* KPI Strip */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(155px, 1fr));
  gap: 0.75rem;
}

.kpi-card {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.35rem;
  padding: 1rem 1.15rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.kpi-card dt {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.kpi-icon {
  color: var(--accent);
  flex-shrink: 0;
}

.kpi-card dd {
  font-family: var(--font-display);
  font-size: 1.8rem;
  line-height: 1.1;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

/* Breakdown Cards */
.breakdown-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
  gap: 0.85rem;
}

.breakdown-card {
  padding: 1.2rem 1.25rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.mini-heading {
  font-family: var(--font-body);
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.95rem;
}

/* GitHub Languages-Style Segmented Bar */
.gh-segmented-bar {
  display: flex;
  width: 100%;
  height: 8px;
  border-radius: var(--radius-pill);
  overflow: hidden;
  background-color: var(--bg-elevated);
  gap: 2px;
  margin-bottom: 1.05rem;
}

.gh-segment {
  display: block;
  height: 100%;
  min-width: 3px;
}

.domain-legend {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.65rem 1rem;
}

.domain-legend-item {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.82rem;
  min-width: 0;
}

.domain-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.domain-name {
  color: var(--text-primary);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.domain-pct {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--text-muted);
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

/* GitHub Activity Overview-Style Breakdown */
.type-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.type-row {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.type-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.84rem;
}

.type-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--text-secondary);
}

.type-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}

.type-values {
  display: inline-flex;
  align-items: baseline;
  gap: 0.45rem;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.type-values strong {
  font-weight: 500;
  color: var(--text-primary);
}

.type-share {
  font-size: 0.72rem;
  color: var(--text-muted);
  min-width: 2.3rem;
  text-align: right;
}

.type-bar-track {
  height: 5px;
  border-radius: var(--radius-pill);
  background-color: var(--bg-elevated);
  overflow: hidden;
}

.type-bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background-color: var(--accent);
}

@media (max-width: 1120px) {
  .gh-graph-card {
    --cell-size: 11px;
  }
}

@media (max-width: 768px) {
  .gh-graph-card {
    padding: 0.95rem 0.95rem 0.85rem;
  }

  .gh-calendar-table {
    margin: 0;
  }

  .gh-graph-footer {
    flex-direction: column;
    align-items: flex-start;
  }

  .gh-legend {
    margin-left: 0;
  }

  .domain-legend {
    grid-template-columns: 1fr;
  }
}
</style>

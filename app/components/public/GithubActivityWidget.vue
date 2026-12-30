<script setup lang="ts">
import type { GithubActivitySnapshot } from '~/data/types'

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

const snapshot = ref<GithubActivitySnapshot | null>(null)
const loadFailed = ref(false)

onMounted(async () => {
  try {
    const res = await fetch('/data/github-activity.json', { cache: 'default' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    snapshot.value = (await res.json()) as GithubActivitySnapshot
  } catch {
    loadFailed.value = true
  }
})

const heatmapWeeks = computed(() => {
  const days = snapshot.value?.daily_contributions ?? []
  const weeks: typeof days[] = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7))
  }
  return weeks.slice(-52)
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
        <span>@{{ snapshot.username }}</span>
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
      <dl class="kpi-grid">
        <div class="kpi-card">
          <dt>Contributions (365d)</dt>
          <dd>{{ snapshot.summary.total_contributions_last_365d.toLocaleString() }}</dd>
        </div>
        <div class="kpi-card">
          <dt>Current Streak</dt>
          <dd>{{ snapshot.summary.current_streak_days }}d</dd>
        </div>
        <div class="kpi-card">
          <dt>Longest Streak</dt>
          <dd>{{ snapshot.summary.longest_streak_days }}d</dd>
        </div>
        <div class="kpi-card">
          <dt>Active Days</dt>
          <dd>{{ activePercent }}</dd>
        </div>
      </dl>

      <div class="heatmap-wrap" role="img" :aria-label="`GitHub contribution heatmap for ${snapshot.username} over the past 52 weeks`">
        <div class="heatmap-grid">
          <div v-for="(week, wIdx) in heatmapWeeks" :key="wIdx" class="heatmap-col">
            <span
              v-for="day in week"
              :key="day.date"
              class="heatmap-cell"
              :class="`level-${day.level}`"
              :title="`${day.date}: ${day.count} contributions`"
            ></span>
          </div>
        </div>
        <div class="heatmap-legend" aria-hidden="true">
          <span>Less</span>
          <span class="heatmap-cell level-0"></span>
          <span class="heatmap-cell level-1"></span>
          <span class="heatmap-cell level-2"></span>
          <span class="heatmap-cell level-3"></span>
          <span class="heatmap-cell level-4"></span>
          <span>More</span>
        </div>
      </div>

      <div class="breakdown-grid">
        <div class="breakdown-card">
          <h3 class="mini-heading">Domain Focus</h3>
          <ul class="domain-list">
            <li v-for="item in snapshot.domain_distribution" :key="item.category" class="domain-item">
              <div class="domain-row">
                <span>{{ item.category }}</span>
                <span class="domain-pct">{{ item.percentage }}%</span>
              </div>
              <div class="domain-bar-track">
                <div class="domain-bar-fill" :style="{ width: `${Math.min(100, Math.max(0, item.percentage))}%` }"></div>
              </div>
            </li>
          </ul>
        </div>

        <div class="breakdown-card">
          <h3 class="mini-heading">Activity Breakdown</h3>
          <dl class="type-list">
            <div class="type-row">
              <dt>Commits</dt>
              <dd>{{ snapshot.activity_breakdown.commits.toLocaleString() }}</dd>
            </div>
            <div class="type-row">
              <dt>Pull Requests</dt>
              <dd>{{ snapshot.activity_breakdown.pull_requests.toLocaleString() }}</dd>
            </div>
            <div class="type-row">
              <dt>Issues</dt>
              <dd>{{ snapshot.activity_breakdown.issues.toLocaleString() }}</dd>
            </div>
            <div class="type-row">
              <dt>Code Reviews</dt>
              <dd>{{ snapshot.activity_breakdown.code_reviews.toLocaleString() }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <p class="transparency-note">
        Aggregated from public &amp; anonymized private personal repositories.
        <span v-if="snapshot.is_fallback_seed"> Showing initial baseline seed until the first scheduled GitHub Actions sync runs.</span>
      </p>
    </div>
  </section>
</template>

<style scoped>
.activity-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--text-muted);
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
  gap: 1.5rem;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.9rem;
}

.kpi-card {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.25rem;
  padding: 1.15rem 1.25rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.kpi-card dt {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.kpi-card dd {
  font-family: var(--font-display);
  font-size: 1.85rem;
  line-height: 1.1;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.heatmap-wrap {
  padding: 1.25rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  overflow-x: auto;
}

.heatmap-grid {
  display: flex;
  gap: 3px;
  min-width: max-content;
}

.heatmap-col {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.heatmap-cell {
  width: 11px;
  height: 11px;
  border-radius: 2px;
  display: block;
}

.level-0 { background-color: #1f1f1c; }
.level-1 { background-color: rgba(143, 179, 154, 0.28); }
.level-2 { background-color: rgba(143, 179, 154, 0.5); }
.level-3 { background-color: rgba(143, 179, 154, 0.75); }
.level-4 { background-color: #8fb39a; }

.heatmap-legend {
  margin-top: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.35rem;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--text-muted);
}

.breakdown-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.breakdown-card {
  padding: 1.25rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.mini-heading {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin-bottom: 1rem;
}

.domain-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.domain-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-bottom: 0.3rem;
}

.domain-pct {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--text-primary);
}

.domain-bar-track {
  height: 5px;
  border-radius: var(--radius-pill);
  background-color: var(--bg-elevated);
  overflow: hidden;
}

.domain-bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background-color: var(--accent);
}

.type-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.type-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.88rem;
}

.type-row:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.type-row dt {
  color: var(--text-secondary);
}

.type-row dd {
  font-family: var(--font-mono);
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.transparency-note {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  line-height: 1.5;
  color: var(--text-muted);
}
</style>

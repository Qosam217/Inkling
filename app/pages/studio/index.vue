<script setup lang="ts">
definePageMeta({ layout: 'studio' })

useHead({
  title: 'Studio Overview',
  meta: [{ name: 'robots', content: 'noindex, nofollow, noarchive' }],
})

interface StudioPostSummary {
  id: string
  kind: 'thought' | 'research'
  status: 'draft' | 'archived' | 'promoted'
}

interface MaintenanceSummary {
  id: string
  status: 'active' | 'frozen' | 'planned' | 'completed'
}

const posts = ref<StudioPostSummary[]>([])
const maintenance = ref<MaintenanceSummary[]>([])
const loadError = ref('')
const loading = ref(true)

onMounted(async () => {
  try {
    const [postsRes, maintRes] = await Promise.all([
      $fetch<{ items: StudioPostSummary[] }>('/api/studio/posts'),
      $fetch<{ items: MaintenanceSummary[] }>('/api/studio/maintenance'),
    ])
    posts.value = postsRes.items || []
    maintenance.value = maintRes.items || []
  } catch (err: unknown) {
    const e = err as {
      data?: { statusMessage?: string; message?: string }
      statusMessage?: string
      message?: string
      statusCode?: number
      response?: { status?: number }
    }
    if (e?.statusCode === 401 || e?.response?.status === 401) {
      await navigateTo('/login', { external: true })
      return
    }
    loadError.value = e?.data?.statusMessage
      || e?.data?.message
      || e?.statusMessage
      || e?.message
      || 'Could not load studio summary.'
  } finally {
    loading.value = false
  }
})

const stats = computed(() => ({
  thoughts: posts.value.filter((p) => p.kind === 'thought').length,
  research: posts.value.filter((p) => p.kind === 'research').length,
  activeProjects: maintenance.value.filter((m) => m.status === 'active').length,
  frozenOrPlanned: maintenance.value.filter((m) => m.status === 'frozen' || m.status === 'planned').length,
}))
</script>

<template>
  <div class="studio-overview">
    <div class="overview-head">
      <p class="section-kicker">
        <span class="section-kicker-index">PRIVATE</span>
        <span>DASHBOARD</span>
      </p>
      <h1 class="section-title">Studio Workspace</h1>
      <p class="section-subtitle">
        100% private area backed by Supabase RLS, HttpOnly session cookies, and private Storage Signed URLs. Nothing here is exposed on public routes.
      </p>
    </div>

    <p v-if="loadError" class="studio-alert">{{ loadError }}</p>

    <dl class="studio-kpi-grid">
      <div class="studio-kpi">
        <dt>Thoughts</dt>
        <dd>{{ loading ? '—' : stats.thoughts }}</dd>
      </div>
      <div class="studio-kpi">
        <dt>Research Notes</dt>
        <dd>{{ loading ? '—' : stats.research }}</dd>
      </div>
      <div class="studio-kpi">
        <dt>Active Projects</dt>
        <dd>{{ loading ? '—' : stats.activeProjects }}</dd>
      </div>
      <div class="studio-kpi">
        <dt>Frozen / Planned</dt>
        <dd>{{ loading ? '—' : stats.frozenOrPlanned }}</dd>
      </div>
    </dl>

    <div class="studio-cards">
      <NuxtLink to="/studio/posts" class="studio-card">
        <span class="card-kicker">01 · POSTS</span>
        <h2 class="card-title">Thoughts &amp; Research</h2>
        <p class="card-desc">
          Draft private markdown notes, attach PDFs &amp; datasets via private Storage Signed URLs, and sandbox external visualization embeds.
        </p>
      </NuxtLink>

      <NuxtLink to="/studio/maintenance" class="studio-card">
        <span class="card-kicker">02 · MAINTENANCE</span>
        <h2 class="card-title">Project Maintenance Tracker</h2>
        <p class="card-desc">
          Track active, frozen, planned, and completed projects with milestones, blockers, priorities, and review dates.
        </p>
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.overview-head {
  margin-bottom: 2rem;
}

.studio-alert {
  margin-bottom: 1.5rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(220, 100, 100, 0.4);
  background-color: rgba(220, 100, 100, 0.1);
  color: #f0b4b4;
  font-size: 0.88rem;
}

.studio-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.studio-kpi {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.25rem;
  padding: 1.25rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.studio-kpi dt {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.studio-kpi dd {
  font-family: var(--font-display);
  font-size: 2rem;
  color: var(--text-primary);
}

.studio-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.25rem;
}

.studio-card {
  padding: 1.5rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.studio-card:hover {
  border-color: var(--border-strong);
  background-color: var(--bg-elevated);
}

.card-kicker {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.card-title {
  font-family: var(--font-display);
  font-size: 1.55rem;
  font-weight: 400;
  color: var(--text-primary);
}

.card-desc {
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-secondary);
}
</style>

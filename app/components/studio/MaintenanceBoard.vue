<script setup lang="ts">
export interface MaintenanceItemRecord {
  id?: string
  project_name: string
  project_slug: string
  domain: 'engineering' | 'programmer' | 'personal' | 'general'
  status: 'active' | 'frozen' | 'planned' | 'completed'
  current_phase: string | null
  next_milestone: string | null
  blocker_notes: string | null
  repo_url: string | null
  target_review_date: string | null
  priority: number
  updated_at?: string
}

const props = defineProps<{
  items: MaintenanceItemRecord[]
  saving: boolean
  error: string
}>()

const emit = defineEmits<{
  save: [payload: MaintenanceItemRecord]
  quickStatus: [id: string, status: MaintenanceItemRecord['status']]
  delete: [id: string]
}>()

const activeTab = ref<'all' | MaintenanceItemRecord['status']>('all')
const domainFilter = ref('')

function emptyItem(): MaintenanceItemRecord {
  return {
    project_name: '',
    project_slug: '',
    domain: 'programmer',
    status: 'active',
    current_phase: '',
    next_milestone: '',
    blocker_notes: '',
    repo_url: '',
    target_review_date: '',
    priority: 3,
  }
}

const form = reactive<MaintenanceItemRecord>(emptyItem())

const counts = computed(() => ({
  all: props.items.length,
  active: props.items.filter((i) => i.status === 'active').length,
  frozen: props.items.filter((i) => i.status === 'frozen').length,
  planned: props.items.filter((i) => i.status === 'planned').length,
  completed: props.items.filter((i) => i.status === 'completed').length,
}))

const filteredItems = computed(() => {
  return props.items.filter((item) => {
    if (activeTab.value !== 'all' && item.status !== activeTab.value) return false
    if (domainFilter.value && item.domain !== domainFilter.value) return false
    return true
  })
})

function editItem(item: MaintenanceItemRecord) {
  Object.assign(form, {
    id: item.id,
    project_name: item.project_name,
    project_slug: item.project_slug,
    domain: item.domain,
    status: item.status,
    current_phase: item.current_phase || '',
    next_milestone: item.next_milestone || '',
    blocker_notes: item.blocker_notes || '',
    repo_url: item.repo_url || '',
    target_review_date: item.target_review_date || '',
    priority: item.priority,
  })
}

function resetForm() {
  Object.assign(form, emptyItem())
  delete form.id
}

function submitForm() {
  emit('save', { ...form })
}
</script>

<template>
  <div class="board-layout">
    <div class="board-main">
      <div class="board-controls">
        <div class="status-tabs" role="tablist" aria-label="Filter projects by status">
          <button
            v-for="tab in (['all', 'active', 'frozen', 'planned', 'completed'] as const)"
            :key="tab"
            type="button"
            role="tab"
            class="tab-btn"
            :class="{ 'is-active': activeTab === tab }"
            :aria-selected="activeTab === tab"
            @click="activeTab = tab"
          >
            <span>{{ tab }}</span>
            <span class="tab-count">{{ counts[tab] }}</span>
          </button>
        </div>

        <select v-model="domainFilter" class="domain-select" aria-label="Filter by domain">
          <option value="">All domains</option>
          <option value="programmer">programmer</option>
          <option value="engineering">engineering</option>
          <option value="personal">personal</option>
          <option value="general">general</option>
        </select>
      </div>

      <p v-if="!filteredItems.length" class="empty-msg">No maintenance items match the current filter.</p>

      <div v-else class="items-grid">
        <article v-for="item in filteredItems" :key="item.id" class="maint-card">
          <div class="maint-head">
            <span class="prio-badge">P{{ item.priority }}</span>
            <span class="domain-tag">{{ item.domain }}</span>
            <select
              class="status-select"
              :value="item.status"
              @change="item.id && emit('quickStatus', item.id, ($event.target as HTMLSelectElement).value as MaintenanceItemRecord['status'])"
            >
              <option value="active">active</option>
              <option value="frozen">frozen</option>
              <option value="planned">planned</option>
              <option value="completed">completed</option>
            </select>
          </div>

          <h3 class="maint-title">{{ item.project_name }}</h3>
          <p v-if="item.current_phase" class="maint-detail"><strong>Phase:</strong> {{ item.current_phase }}</p>
          <p v-if="item.next_milestone" class="maint-detail"><strong>Next:</strong> {{ item.next_milestone }}</p>
          <p v-if="item.blocker_notes" class="maint-blocker"><strong>Blocker:</strong> {{ item.blocker_notes }}</p>

          <div class="maint-foot">
            <span class="review-date">
              {{ item.target_review_date ? `Review ${item.target_review_date}` : 'No review date' }}
            </span>
            <div class="foot-actions">
              <button type="button" class="edit-btn" @click="editItem(item)">Edit</button>
              <button v-if="item.id" type="button" class="del-btn" @click="emit('delete', item.id)">Delete</button>
            </div>
          </div>
        </article>
      </div>
    </div>

    <form class="maint-form" @submit.prevent="submitForm">
      <div class="form-head">
        <h2>{{ form.id ? 'Edit Project' : 'Track Project' }}</h2>
        <button v-if="form.id" type="button" class="edit-btn" @click="resetForm">Cancel</button>
      </div>

      <p v-if="error" class="err-msg" role="alert">{{ error }}</p>

      <label class="field">
        <span>Project Name</span>
        <input v-model="form.project_name" required placeholder="Internal project name" />
      </label>

      <label class="field">
        <span>Slug</span>
        <input v-model="form.project_slug" placeholder="auto-generated" />
      </label>

      <div class="two-col">
        <label class="field">
          <span>Domain</span>
          <select v-model="form.domain">
            <option value="programmer">programmer</option>
            <option value="engineering">engineering</option>
            <option value="personal">personal</option>
            <option value="general">general</option>
          </select>
        </label>

        <label class="field">
          <span>Status</span>
          <select v-model="form.status">
            <option value="active">active</option>
            <option value="frozen">frozen</option>
            <option value="planned">planned</option>
            <option value="completed">completed</option>
          </select>
        </label>
      </div>

      <div class="two-col">
        <label class="field">
          <span>Priority (1=Highest)</span>
          <input v-model.number="form.priority" type="number" min="1" max="5" />
        </label>

        <label class="field">
          <span>Target Review</span>
          <input v-model="form.target_review_date" type="date" />
        </label>
      </div>

      <label class="field">
        <span>Current Phase</span>
        <input v-model="form.current_phase" placeholder="Architecture / MVP / Paused" />
      </label>

      <label class="field">
        <span>Next Milestone</span>
        <input v-model="form.next_milestone" placeholder="Concrete next step" />
      </label>

      <label class="field">
        <span>Blocker Notes</span>
        <textarea v-model="form.blocker_notes" rows="3" placeholder="Private blocker or pause reason"></textarea>
      </label>

      <label class="field">
        <span>Repo URL (HTTPS optional)</span>
        <input v-model="form.repo_url" type="url" placeholder="https://github.com/..." />
      </label>

      <button type="submit" class="btn btn-primary" :disabled="saving">
        {{ saving ? 'Saving…' : (form.id ? 'Update Item' : 'Add Project') }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.board-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
  gap: 1.5rem;
  align-items: start;
}

.board-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.status-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.42rem 0.75rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  text-transform: uppercase;
  color: var(--text-muted);
}

.tab-btn.is-active {
  border-color: var(--accent);
  color: var(--text-primary);
}

.tab-count {
  color: var(--accent);
}

.domain-select,
.status-select {
  padding: 0.42rem 0.65rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-medium);
  background-color: var(--bg-surface);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 0.72rem;
}

.empty-msg {
  padding: 2rem;
  border-radius: var(--radius-md);
  border: 1px dashed var(--border-medium);
  color: var(--text-muted);
  font-size: 0.9rem;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.maint-card {
  padding: 1.2rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.maint-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.prio-badge {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  padding: 0.18rem 0.42rem;
  border-radius: var(--radius-sm);
  background-color: var(--accent-soft);
  color: var(--accent);
}

.domain-tag {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--text-muted);
  text-transform: uppercase;
}

.status-select {
  margin-left: auto;
}

.maint-title {
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 400;
  color: var(--text-primary);
}

.maint-detail,
.maint-blocker {
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--text-secondary);
}

.maint-blocker {
  color: #e4ba9b;
}

.maint-foot {
  margin-top: auto;
  padding-top: 0.8rem;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.review-date {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--text-muted);
}

.foot-actions {
  display: inline-flex;
  gap: 0.65rem;
}

.edit-btn,
.del-btn {
  font-family: var(--font-mono);
  font-size: 0.72rem;
}

.edit-btn {
  color: var(--accent);
}

.del-btn {
  color: #e29d9d;
}

.maint-form {
  padding: 1.35rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.form-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.form-head h2 {
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 400;
  color: var(--text-primary);
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.7rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field span {
  font-family: var(--font-mono);
  font-size: 0.66rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.field input,
.field select,
.field textarea {
  padding: 0.58rem 0.72rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-medium);
  background-color: var(--bg-base);
  color: var(--text-primary);
  font-size: 0.85rem;
}

.err-msg {
  font-size: 0.82rem;
  color: #f0b4b4;
}

@media (max-width: 960px) {
  .board-layout {
    grid-template-columns: 1fr;
  }
}
</style>

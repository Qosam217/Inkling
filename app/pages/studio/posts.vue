<script setup lang="ts">
import type { AttachmentItem } from '~/components/studio/AttachmentUploader.vue'
import PostEditor, { type StudioPostRecord } from '~/components/studio/PostEditor.vue'

definePageMeta({ layout: 'studio' })

useHead({
  title: 'Studio Posts — Private',
  meta: [{ name: 'robots', content: 'noindex, nofollow, noarchive' }],
})

function emptyPost(): StudioPostRecord {
  return {
    title: '',
    slug: '',
    kind: 'thought',
    domain: 'general',
    status: 'draft',
    summary: '',
    body_mdx: '',
    tags: [],
    external_embeds: [],
  }
}

const posts = ref<StudioPostRecord[]>([])
const selected = ref<StudioPostRecord>(emptyPost())
const attachments = ref<AttachmentItem[]>([])
const filterKind = ref('')
const filterDomain = ref('')
const filterStatus = ref('')
const searchQuery = ref('')
const loading = ref(false)
const saving = ref(false)
const errorMsg = ref('')

function extractError(err: unknown, fallback: string) {
  const e = err as {
    data?: { statusMessage?: string; message?: string }
    statusMessage?: string
    message?: string
    statusCode?: number
    response?: { status?: number }
  }
  if (e?.statusCode === 401 || e?.response?.status === 401) {
    navigateTo('/login', { external: true })
  }
  return e?.data?.statusMessage || e?.data?.message || e?.statusMessage || e?.message || fallback
}

async function loadPosts() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await $fetch<{ items: StudioPostRecord[] }>('/api/studio/posts', {
      query: {
        kind: filterKind.value || undefined,
        domain: filterDomain.value || undefined,
        status: filterStatus.value || undefined,
        q: searchQuery.value || undefined,
      },
    })
    posts.value = res.items || []
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to load posts.')
  } finally {
    loading.value = false
  }
}

async function selectPost(id: string) {
  errorMsg.value = ''
  try {
    const res = await $fetch<{ item: StudioPostRecord; attachments: AttachmentItem[] }>(`/api/studio/posts/${id}`)
    selected.value = res.item
    attachments.value = res.attachments || []
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to load post detail.')
  }
}

function startNew() {
  selected.value = emptyPost()
  attachments.value = []
  errorMsg.value = ''
}

async function savePost(payload: StudioPostRecord) {
  saving.value = true
  errorMsg.value = ''
  try {
    if (payload.id) {
      const res = await $fetch<{ item: StudioPostRecord }>(`/api/studio/posts/${payload.id}`, {
        method: 'PATCH',
        body: payload,
      })
      selected.value = res.item
    } else {
      const res = await $fetch<{ item: StudioPostRecord }>('/api/studio/posts', {
        method: 'POST',
        body: payload,
      })
      selected.value = res.item
      attachments.value = []
    }
    await loadPosts()
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to save post.')
  } finally {
    saving.value = false
  }
}

async function deletePost(id: string) {
  errorMsg.value = ''
  try {
    await $fetch(`/api/studio/posts/${id}`, { method: 'DELETE' })
    startNew()
    await loadPosts()
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to delete post.')
  }
}

async function refreshAttachments() {
  if (!selected.value.id) return
  await selectPost(selected.value.id)
}

watch([filterKind, filterDomain, filterStatus], () => {
  loadPosts()
})

onMounted(() => {
  loadPosts()
})
</script>

<template>
  <div class="posts-page">
    <div class="page-head">
      <div>
        <p class="section-kicker">
          <span class="section-kicker-index">01</span>
          <span>PRIVATE ARCHIVE</span>
        </p>
        <h1 class="section-title">Thoughts &amp; Research</h1>
      </div>
      <button type="button" class="btn btn-primary" @click="startNew">+ New Post</button>
    </div>

    <div class="filter-bar">
      <input v-model="searchQuery" type="search" placeholder="Search title, tags…" @keyup.enter="loadPosts" />
      <select v-model="filterKind">
        <option value="">All kinds</option>
        <option value="thought">thought</option>
        <option value="research">research</option>
      </select>
      <select v-model="filterDomain">
        <option value="">All domains</option>
        <option value="engineering">engineering</option>
        <option value="programmer">programmer</option>
        <option value="personal">personal</option>
        <option value="general">general</option>
      </select>
      <select v-model="filterStatus">
        <option value="">All statuses</option>
        <option value="draft">draft</option>
        <option value="archived">archived</option>
        <option value="promoted">promoted</option>
      </select>
      <button type="button" class="btn btn-secondary filter-btn" @click="loadPosts">Apply</button>
    </div>

    <div class="workspace-grid">
      <aside class="post-list-panel">
        <p v-if="loading" class="list-hint">Loading…</p>
        <p v-else-if="!posts.length" class="list-hint">No posts yet. Create your first private note.</p>

        <ul v-else class="post-list">
          <li v-for="post in posts" :key="post.id">
            <button
              type="button"
              class="post-list-item"
              :class="{ 'is-active': selected.id === post.id }"
              @click="post.id && selectPost(post.id)"
            >
              <span class="item-meta">{{ post.kind }} · {{ post.domain }} · {{ post.status }}</span>
              <span class="item-title">{{ post.title }}</span>
            </button>
          </li>
        </ul>
      </aside>

      <PostEditor
        v-model="selected"
        :attachments="attachments"
        :saving="saving"
        :error="errorMsg"
        @save="savePost"
        @delete="deletePost"
        @refresh-attachments="refreshAttachments"
        @new-post="startNew"
      />
    </div>
  </div>
</template>

<style scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-bottom: 1.5rem;
}

.filter-bar input,
.filter-bar select {
  padding: 0.52rem 0.78rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-medium);
  background-color: var(--bg-surface);
  color: var(--text-primary);
  font-size: 0.84rem;
}

.filter-bar input {
  flex: 1 1 220px;
}

.filter-btn {
  padding: 0.52rem 0.9rem;
  font-size: 0.8rem;
}

.workspace-grid {
  display: grid;
  grid-template-columns: minmax(240px, 320px) minmax(0, 1fr);
  gap: 1.25rem;
  align-items: start;
}

.post-list-panel {
  padding: 0.85rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.list-hint {
  padding: 0.75rem;
  font-size: 0.84rem;
  color: var(--text-muted);
}

.post-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.post-list-item {
  width: 100%;
  text-align: left;
  padding: 0.75rem;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.post-list-item:hover {
  background-color: var(--bg-elevated);
}

.post-list-item.is-active {
  background-color: var(--bg-hover);
  border-color: var(--border-medium);
}

.item-meta {
  font-family: var(--font-mono);
  font-size: 0.66rem;
  text-transform: uppercase;
  color: var(--accent);
}

.item-title {
  font-size: 0.9rem;
  color: var(--text-primary);
}

@media (max-width: 900px) {
  .workspace-grid {
    grid-template-columns: 1fr;
  }
}
</style>

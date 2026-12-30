<script setup lang="ts">
import AttachmentUploader, { type AttachmentItem } from './AttachmentUploader.vue'
import SandboxedEmbed, { type EmbedViewItem } from './SandboxedEmbed.vue'

export interface StudioPostRecord {
  id?: string
  title: string
  slug: string
  kind: 'thought' | 'research'
  domain: 'engineering' | 'programmer' | 'personal' | 'general'
  status: 'draft' | 'archived' | 'promoted'
  summary: string | null
  body_mdx: string
  tags: string[]
  external_embeds: EmbedViewItem[]
  updated_at?: string
}

const props = defineProps<{
  modelValue: StudioPostRecord
  attachments: AttachmentItem[]
  saving: boolean
  error: string
}>()

const emit = defineEmits<{
  save: [payload: StudioPostRecord]
  delete: [id: string]
  refreshAttachments: []
  newPost: []
}>()

const form = reactive<StudioPostRecord>({
  id: props.modelValue.id,
  title: props.modelValue.title,
  slug: props.modelValue.slug,
  kind: props.modelValue.kind,
  domain: props.modelValue.domain,
  status: props.modelValue.status,
  summary: props.modelValue.summary || '',
  body_mdx: props.modelValue.body_mdx,
  tags: [...(props.modelValue.tags || [])],
  external_embeds: (props.modelValue.external_embeds || []).map((e) => ({ ...e })),
})

const tagsText = ref((props.modelValue.tags || []).join(', '))
const copyStatus = ref('')

const newEmbed = reactive<EmbedViewItem>({
  id: '',
  title: '',
  provider: 'observable',
  url: '',
  height: 420,
  caption: '',
})

watch(
  () => props.modelValue,
  (next) => {
    form.id = next.id
    form.title = next.title
    form.slug = next.slug
    form.kind = next.kind
    form.domain = next.domain
    form.status = next.status
    form.summary = next.summary || ''
    form.body_mdx = next.body_mdx
    form.tags = [...(next.tags || [])]
    form.external_embeds = (next.external_embeds || []).map((e) => ({ ...e }))
    tagsText.value = (next.tags || []).join(', ')
    copyStatus.value = ''
  },
  { deep: true },
)

function addEmbed() {
  if (!newEmbed.title.trim() || !newEmbed.url.trim()) return
  form.external_embeds.push({
    id: `embed-${Date.now()}`,
    title: newEmbed.title.trim(),
    provider: newEmbed.provider || 'external',
    url: newEmbed.url.trim(),
    height: Number(newEmbed.height || 420),
    caption: newEmbed.caption?.trim() || '',
  })
  newEmbed.title = ''
  newEmbed.url = ''
  newEmbed.caption = ''
}

function removeEmbed(id: string) {
  form.external_embeds = form.external_embeds.filter((item) => item.id !== id)
}

function handleSubmit() {
  const tags = tagsText.value
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

  emit('save', {
    ...form,
    tags,
  })
}

async function copyStaticExport() {
  const exportMarkdown = [
    '---',
    `title: "${form.title.replaceAll('"', '\\"')}"`,
    `slug: "${form.slug}"`,
    `kind: "${form.kind}"`,
    `domain: "${form.domain}"`,
    `summary: "${String(form.summary || '').replaceAll('"', '\\"')}"`,
    `tags: [${tagsText.value.split(',').map((t) => t.trim()).filter(Boolean).map((t) => `"${t}"`).join(', ')}]`,
    '---',
    '',
    form.body_mdx,
  ].join('\n')

  try {
    await navigator.clipboard.writeText(exportMarkdown)
    copyStatus.value = 'Copied Markdown export for manual promotion.'
  } catch {
    copyStatus.value = 'Clipboard unavailable in this browser context.'
  }
}
</script>

<template>
  <form class="editor-panel" @submit.prevent="handleSubmit">
    <div class="editor-top">
      <div>
        <span class="editor-kicker">{{ form.id ? 'EDIT PRIVATE POST' : 'NEW PRIVATE POST' }}</span>
        <h2 class="editor-heading">{{ form.title || 'Untitled Note' }}</h2>
      </div>
      <div class="editor-top-actions">
        <button v-if="form.id" type="button" class="btn btn-secondary btn-sm" @click="copyStaticExport">
          Copy Static Export
        </button>
        <button v-if="form.id" type="button" class="btn btn-secondary btn-sm" @click="emit('newPost')">
          + New
        </button>
        <button v-if="form.id" type="button" class="del-link" @click="emit('delete', form.id)">
          Delete
        </button>
      </div>
    </div>

    <p v-if="copyStatus" class="ok-msg">{{ copyStatus }}</p>
    <p v-if="error" class="err-msg" role="alert">{{ error }}</p>

    <div class="field-grid">
      <label class="field span-2">
        <span>Title</span>
        <input v-model="form.title" required placeholder="Research note or thought title" />
      </label>

      <label class="field">
        <span>Slug</span>
        <input v-model="form.slug" placeholder="auto-generated-from-title" />
      </label>

      <label class="field">
        <span>Kind</span>
        <select v-model="form.kind">
          <option value="thought">thought</option>
          <option value="research">research</option>
        </select>
      </label>

      <label class="field">
        <span>Domain</span>
        <select v-model="form.domain">
          <option value="general">general</option>
          <option value="engineering">engineering</option>
          <option value="programmer">programmer</option>
          <option value="personal">personal</option>
        </select>
      </label>

      <label class="field">
        <span>Status</span>
        <select v-model="form.status">
          <option value="draft">draft</option>
          <option value="archived">archived</option>
          <option value="promoted">promoted (manual copy done)</option>
        </select>
      </label>
    </div>

    <label class="field">
      <span>Summary</span>
      <input v-model="form.summary" placeholder="Short internal summary" />
    </label>

    <label class="field">
      <span>Tags (comma-separated)</span>
      <input v-model="tagsText" placeholder="neutronics, architecture, local-first" />
    </label>

    <label class="field">
      <span>Body (Markdown / MDX)</span>
      <textarea v-model="form.body_mdx" rows="10" placeholder="Write private research notes, equations, or thoughts…"></textarea>
    </label>

    <div class="embeds-section">
      <h3 class="mini-title">Sandboxed External Embeds (HTTPS Allowlist)</h3>
      <div class="embed-form-row">
        <input v-model="newEmbed.title" type="text" placeholder="Embed title" />
        <input v-model="newEmbed.provider" type="text" placeholder="provider" class="provider-in" />
        <input v-model="newEmbed.url" type="url" placeholder="https://observablehq.com/embed/..." />
        <button type="button" class="btn btn-secondary btn-sm" @click="addEmbed">Add Embed</button>
      </div>

      <div v-for="embed in form.external_embeds" :key="embed.id" class="embed-item-wrap">
        <SandboxedEmbed :embed="embed" />
        <button type="button" class="del-link embed-rm" @click="removeEmbed(embed.id)">Remove embed</button>
      </div>
    </div>

    <AttachmentUploader
      :post-id="form.id || null"
      :attachments="attachments"
      @changed="emit('refreshAttachments')"
    />

    <div class="editor-footer">
      <button type="submit" class="btn btn-primary" :disabled="saving">
        {{ saving ? 'Saving…' : (form.id ? 'Save Changes' : 'Create Private Post') }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.editor-panel {
  padding: 1.5rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.editor-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border-subtle);
}

.editor-kicker {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.editor-heading {
  font-family: var(--font-display);
  font-size: 1.55rem;
  font-weight: 400;
  color: var(--text-primary);
}

.editor-top-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.btn-sm {
  padding: 0.42rem 0.78rem;
  font-size: 0.76rem;
}

.del-link {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: #e29d9d;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 0.85rem;
}

.span-2 {
  grid-column: span 2;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field span {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.field input,
.field select,
.field textarea,
.embed-form-row input {
  padding: 0.62rem 0.78rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-medium);
  background-color: var(--bg-base);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: 0.88rem;
}

.field textarea {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  line-height: 1.55;
  resize: vertical;
}

.embeds-section {
  padding: 1.1rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-base);
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.mini-title {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-primary);
}

.embed-form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.embed-form-row input {
  flex: 1 1 180px;
}

.provider-in {
  max-width: 130px;
}

.embed-item-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.embed-rm {
  align-self: flex-end;
}

.ok-msg {
  font-size: 0.82rem;
  color: var(--accent);
}

.err-msg {
  padding: 0.65rem 0.85rem;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(220, 100, 100, 0.4);
  background-color: rgba(220, 100, 100, 0.1);
  color: #f0b4b4;
  font-size: 0.84rem;
}

.editor-footer {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 680px) {
  .span-2 {
    grid-column: span 1;
  }
}
</style>

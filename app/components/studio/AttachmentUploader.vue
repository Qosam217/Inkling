<script setup lang="ts">
export interface AttachmentItem {
  id: string
  label: string
  attachment_type: 'pdf' | 'dataset' | 'embed_config' | 'other'
  mime_type: string | null
  size_bytes: number | null
  created_at: string
}

const props = defineProps<{
  postId: string | null
  attachments: AttachmentItem[]
}>()

const emit = defineEmits<{
  changed: []
}>()

const label = ref('')
const selectedFile = ref<File | null>(null)
const uploading = ref(false)
const busyId = ref<string | null>(null)
const errorMsg = ref('')

function formatBytes(bytes: number | null) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  selectedFile.value = input.files?.[0] ?? null
  if (selectedFile.value && !label.value.trim()) {
    label.value = selectedFile.value.name
  }
}

async function uploadAttachment() {
  if (!props.postId || !selectedFile.value) return
  errorMsg.value = ''
  uploading.value = true
  try {
    const form = new FormData()
    form.append('file', selectedFile.value)
    form.append('label', label.value.trim() || selectedFile.value.name)

    await $fetch(`/api/studio/posts/${props.postId}/attachments`, {
      method: 'POST',
      body: form,
    })

    label.value = ''
    selectedFile.value = null
    emit('changed')
  } catch (err: unknown) {
    errorMsg.value = (err as { data?: { statusMessage?: string } })?.data?.statusMessage || 'Upload failed.'
  } finally {
    uploading.value = false
  }
}

async function openSignedUrl(item: AttachmentItem) {
  errorMsg.value = ''
  busyId.value = item.id
  try {
    const res = await $fetch<{ url: string; expiresIn: number }>(`/api/studio/attachments/${item.id}/signed-url`)
    window.open(res.url, '_blank', 'noopener,noreferrer')
  } catch (err: unknown) {
    errorMsg.value = (err as { data?: { statusMessage?: string } })?.data?.statusMessage || 'Could not generate signed URL.'
  } finally {
    busyId.value = null
  }
}

async function deleteAttachment(item: AttachmentItem) {
  errorMsg.value = ''
  busyId.value = item.id
  try {
    await $fetch(`/api/studio/attachments/${item.id}`, { method: 'DELETE' })
    emit('changed')
  } catch (err: unknown) {
    errorMsg.value = (err as { data?: { statusMessage?: string } })?.data?.statusMessage || 'Delete failed.'
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <div class="uploader-box">
    <div class="uploader-head">
      <h3 class="uploader-title">Private Attachments (PDF / Datasets)</h3>
      <span class="uploader-note">Bucket: studio-private-assets · Signed URLs</span>
    </div>

    <p v-if="!postId" class="muted-hint">Save this post first before uploading private files.</p>

    <template v-else>
      <div class="upload-row">
        <input v-model="label" type="text" placeholder="Attachment label" class="studio-input" />
        <input
          type="file"
          class="file-input"
          accept=".pdf,.csv,.txt,.json,.parquet,.xlsx,.zip,.png,.jpg,.jpeg,.webp,.npy,.npz,.h5,.hdf5,.dat"
          @change="onFileChange"
        />
        <button
          type="button"
          class="btn btn-secondary"
          :disabled="!selectedFile || uploading"
          @click="uploadAttachment"
        >
          {{ uploading ? 'Uploading…' : 'Upload' }}
        </button>
      </div>

      <p v-if="errorMsg" class="err-msg">{{ errorMsg }}</p>

      <ul v-if="attachments.length" class="att-list">
        <li v-for="item in attachments" :key="item.id" class="att-item">
          <div class="att-meta">
            <span class="att-label">{{ item.label }}</span>
            <span class="att-sub">{{ item.attachment_type.toUpperCase() }} · {{ formatBytes(item.size_bytes) }}</span>
          </div>
          <div class="att-actions">
            <button
              type="button"
              class="btn btn-secondary att-btn"
              :disabled="busyId === item.id"
              @click="openSignedUrl(item)"
            >
              Open Signed URL
            </button>
            <button
              type="button"
              class="att-del-btn"
              :disabled="busyId === item.id"
              @click="deleteAttachment(item)"
            >
              Delete
            </button>
          </div>
        </li>
      </ul>
      <p v-else class="muted-hint">No private attachments uploaded yet.</p>
    </template>
  </div>
</template>

<style scoped>
.uploader-box {
  padding: 1.15rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-base);
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.uploader-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.uploader-title {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-primary);
}

.uploader-note {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--accent);
}

.upload-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  align-items: center;
}

.studio-input {
  flex: 1 1 180px;
  padding: 0.52rem 0.72rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-medium);
  background-color: var(--bg-surface);
  color: var(--text-primary);
  font-size: 0.85rem;
}

.file-input {
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.muted-hint {
  font-size: 0.82rem;
  color: var(--text-muted);
}

.err-msg {
  font-size: 0.82rem;
  color: #f0b4b4;
}

.att-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.att-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
  padding: 0.65rem 0.8rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
}

.att-meta {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.att-label {
  font-size: 0.86rem;
  color: var(--text-primary);
}

.att-sub {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--text-muted);
}

.att-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
}

.att-btn {
  padding: 0.36rem 0.68rem;
  font-size: 0.74rem;
}

.att-del-btn {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: #e29d9d;
}
</style>

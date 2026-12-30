<script setup lang="ts">
import MaintenanceBoard, { type MaintenanceItemRecord } from '~/components/studio/MaintenanceBoard.vue'

definePageMeta({ layout: 'studio' })

useHead({
  title: 'Studio Maintenance — Private',
  meta: [{ name: 'robots', content: 'noindex, nofollow, noarchive' }],
})

const items = ref<MaintenanceItemRecord[]>([])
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

async function loadItems() {
  errorMsg.value = ''
  try {
    const res = await $fetch<{ items: MaintenanceItemRecord[] }>('/api/studio/maintenance')
    items.value = res.items || []
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to load maintenance items.')
  }
}

async function saveItem(payload: MaintenanceItemRecord) {
  saving.value = true
  errorMsg.value = ''
  try {
    if (payload.id) {
      await $fetch(`/api/studio/maintenance/${payload.id}`, {
        method: 'PATCH',
        body: payload,
      })
    } else {
      await $fetch('/api/studio/maintenance', {
        method: 'POST',
        body: payload,
      })
    }
    await loadItems()
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to save project item.')
  } finally {
    saving.value = false
  }
}

async function quickStatus(id: string, status: MaintenanceItemRecord['status']) {
  errorMsg.value = ''
  try {
    await $fetch(`/api/studio/maintenance/${id}`, {
      method: 'PATCH',
      body: { status },
    })
    await loadItems()
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to update status.')
  }
}

async function deleteItem(id: string) {
  errorMsg.value = ''
  try {
    await $fetch(`/api/studio/maintenance/${id}`, { method: 'DELETE' })
    await loadItems()
  } catch (err: unknown) {
    errorMsg.value = extractError(err, 'Failed to delete item.')
  }
}

onMounted(() => {
  loadItems()
})
</script>

<template>
  <div>
    <div class="page-head">
      <p class="section-kicker">
        <span class="section-kicker-index">02</span>
        <span>PRIVATE PLANNING</span>
      </p>
      <h1 class="section-title">Maintenance Tracker</h1>
      <p class="section-subtitle">
        Track active, frozen, planned, and completed projects. Never exposed to any public route or JSON endpoint.
      </p>
    </div>

    <MaintenanceBoard
      :items="items"
      :saving="saving"
      :error="errorMsg"
      @save="saveItem"
      @quick-status="quickStatus"
      @delete="deleteItem"
    />
  </div>
</template>

<style scoped>
.page-head {
  margin-bottom: 1.75rem;
}
</style>

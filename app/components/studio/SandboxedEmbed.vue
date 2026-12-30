<script setup lang="ts">
export interface EmbedViewItem {
  id: string
  title: string
  provider?: string
  url: string
  height?: number
  caption?: string
}

const props = defineProps<{
  embed: EmbedViewItem
}>()

const safeHeight = computed(() => {
  const num = Number(props.embed.height || 420)
  return Number.isFinite(num) ? Math.max(200, Math.min(900, Math.round(num))) : 420
})

const isHttps = computed(() => {
  try {
    return new URL(props.embed.url).protocol === 'https:'
  } catch {
    return false
  }
})
</script>

<template>
  <figure class="embed-box">
    <figcaption class="embed-head">
      <span class="embed-title">{{ embed.title }}</span>
      <span class="embed-badge">SANDBOXED · {{ embed.provider || 'external' }}</span>
    </figcaption>

    <iframe
      v-if="isHttps"
      :src="embed.url"
      :title="embed.title"
      :style="{ height: `${safeHeight}px` }"
      class="embed-frame"
      sandbox="allow-scripts allow-same-origin"
      referrerpolicy="no-referrer"
      loading="lazy"
      allow="fullscreen"
    ></iframe>
    <p v-else class="embed-blocked">Blocked: embed URL must use HTTPS.</p>

    <p v-if="embed.caption" class="embed-caption">{{ embed.caption }}</p>
  </figure>
</template>

<style scoped>
.embed-box {
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-base);
  overflow: hidden;
}

.embed-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--border-subtle);
}

.embed-title {
  font-size: 0.85rem;
  color: var(--text-primary);
}

.embed-badge {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
}

.embed-frame {
  width: 100%;
  display: block;
  border: 0;
  background-color: #0e0e0d;
}

.embed-blocked {
  padding: 1rem;
  color: #f0b4b4;
  font-size: 0.84rem;
}

.embed-caption {
  padding: 0.6rem 0.9rem;
  border-top: 1px solid var(--border-subtle);
  font-size: 0.78rem;
  color: var(--text-muted);
}
</style>

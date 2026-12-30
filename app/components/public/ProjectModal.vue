<script setup lang="ts">
import { ChevronLeft, ChevronRight, ExternalLink, X } from '@lucide/vue'
import type { ProjectItem } from '~/data/types'

const props = withDefaults(
  defineProps<{
    project: ProjectItem | null
    hasMultiple?: boolean
  }>(),
  {
    hasMultiple: false,
  },
)

const emit = defineEmits<{
  close: []
  prev: []
  next: []
}>()

const videoRef = ref<HTMLVideoElement | null>(null)
const closeBtnRef = ref<HTMLButtonElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
let previouslyFocused: HTMLElement | null = null

function getFocusableElements() {
  if (!panelRef.value) return []
  return Array.from(
    panelRef.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), iframe, video[controls], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null)
}

function stopVideo() {
  if (videoRef.value) {
    videoRef.value.pause()
    videoRef.value.currentTime = 0
  }
}

function handleClose() {
  stopVideo()
  emit('close')
}

function handleKeydown(event: KeyboardEvent) {
  if (!props.project) return
  if (event.key === 'Escape') {
    handleClose()
  } else if (event.key === 'ArrowLeft' && props.hasMultiple) {
    emit('prev')
  } else if (event.key === 'ArrowRight' && props.hasMultiple) {
    emit('next')
  } else if (event.key === 'Tab') {
    const focusable = getFocusableElements()
    if (!focusable.length) return
    const first = focusable[0]!
    const last = focusable[focusable.length - 1]!
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
}

watch(
  () => props.project,
  async (newProject, oldProject) => {
    if (!import.meta.client) return
    if (newProject) {
      if (!oldProject) {
        previouslyFocused = document.activeElement as HTMLElement | null
      }
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeydown)
      await nextTick()
      closeBtnRef.value?.focus()
      if (videoRef.value) {
        videoRef.value.load()
        videoRef.value.play().catch(() => {})
      }
    } else {
      stopVideo()
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeydown)
      previouslyFocused?.focus?.()
      previouslyFocused = null
    }
  },
)

onBeforeUnmount(() => {
  if (!import.meta.client) return
  stopVideo()
  document.body.style.overflow = ''
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <ClientOnly>
    <Teleport to="body">
      <Transition name="modal-fade">
        <div
          v-if="project"
          class="modal-backdrop"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="`modal-title-${project.id}`"
          @click.self="handleClose"
        >
          <div ref="panelRef" class="modal-panel">
            <header class="modal-header">
              <div class="modal-header-meta">
                <span class="modal-index">{{ project.index }}</span>
                <span class="modal-dot" aria-hidden="true">·</span>
                <span class="modal-category">{{ project.category }}</span>
                <span class="modal-dot" aria-hidden="true">·</span>
                <span class="modal-year">{{ project.year }}</span>
              </div>

              <button
                ref="closeBtnRef"
                type="button"
                class="modal-close-btn"
                aria-label="Close project details"
                @click="handleClose"
              >
                <X :size="18" :stroke-width="1.8" />
              </button>
            </header>

            <div class="modal-scroll">
              <div v-if="project.videoUrl" class="video-stage">
                <iframe
                  v-if="project.videoType === 'embed'"
                  :key="`embed-${project.videoUrl}`"
                  :src="project.videoUrl"
                  :title="`${project.title} preview`"
                  class="video-player"
                  sandbox="allow-scripts allow-same-origin"
                  referrerpolicy="no-referrer"
                  allow="fullscreen"
                ></iframe>
                <video
                  v-else
                  ref="videoRef"
                  :key="`video-${project.videoUrl}`"
                  class="video-player"
                  :poster="project.image"
                  controls
                  muted
                  loop
                  playsinline
                  preload="metadata"
                >
                  <source :src="project.videoUrl" type="video/mp4" />
                </video>
              </div>

              <div class="modal-body">
                <div class="modal-title-block">
                  <h2 :id="`modal-title-${project.id}`" class="modal-title">
                    {{ project.title }}
                  </h2>
                  <p class="modal-subtitle">{{ project.subtitle }}</p>
                </div>

                <dl class="modal-specs">
                  <div class="spec-cell">
                    <dt>Role</dt>
                    <dd>{{ project.role }}</dd>
                  </div>
                  <div class="spec-cell">
                    <dt>Category</dt>
                    <dd>{{ project.category }}</dd>
                  </div>
                  <div class="spec-cell">
                    <dt>Period</dt>
                    <dd>{{ project.year }}</dd>
                  </div>
                </dl>

                <div class="modal-section">
                  <h3 class="modal-section-heading">Overview</h3>
                  <p class="modal-overview">{{ project.overview }}</p>
                </div>

                <div v-if="project.highlights.length" class="modal-section">
                  <h3 class="modal-section-heading">Key Notes</h3>
                  <ul class="modal-highlights">
                    <li v-for="(item, idx) in project.highlights" :key="idx">
                      {{ item }}
                    </li>
                  </ul>
                </div>

                <div class="modal-section">
                  <h3 class="modal-section-heading">Stack / Methods</h3>
                  <ul class="inline-meta-list">
                    <li v-for="tech in project.techStack" :key="tech">
                      {{ tech }}
                    </li>
                  </ul>
                </div>
              </div>

              <div v-if="!project.videoUrl && project.specLines?.length" class="spec-stage">
                <p class="spec-stage-label">SYSTEM SUMMARY</p>
                <ul class="spec-stage-lines">
                  <li v-for="(line, idx) in project.specLines" :key="idx">{{ line }}</li>
                </ul>
              </div>
            </div>

            <footer class="modal-footer">
              <div class="modal-links">
                <a
                  v-if="project.liveUrl"
                  :href="project.liveUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-primary"
                >
                  <span>Live Preview</span>
                  <ExternalLink :size="14" :stroke-width="1.9" />
                </a>
                <a
                  v-if="project.repoUrl"
                  :href="project.repoUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-secondary"
                >
                  <span>GitHub</span>
                  <ExternalLink :size="14" :stroke-width="1.8" />
                </a>
              </div>

              <div v-if="hasMultiple" class="modal-switcher">
                <button
                  type="button"
                  class="switch-btn"
                  aria-label="Previous project"
                  @click="emit('prev')"
                >
                  <ChevronLeft :size="16" :stroke-width="1.8" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  class="switch-btn"
                  aria-label="Next project"
                  @click="emit('next')"
                >
                  <span>Next</span>
                  <ChevronRight :size="16" :stroke-width="1.8" />
                </button>
              </div>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>
  </ClientOnly>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background-color: rgba(10, 10, 9, 0.86);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(0.85rem, 2.5vw, 2rem);
}

.modal-panel {
  width: 100%;
  max-width: 820px;
  max-height: min(92vh, 860px);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-medium);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-modal);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.9rem 1.35rem;
  border-bottom: 1px solid var(--border-subtle);
}

.modal-header-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.74rem;
}

.modal-index {
  color: var(--accent);
}

.modal-category {
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.modal-dot,
.modal-year {
  color: var(--text-muted);
}

.modal-close-btn {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.modal-close-btn:hover {
  background-color: var(--bg-elevated);
  color: var(--text-primary);
}

.modal-scroll {
  overflow-y: auto;
  flex: 1;
}

.video-stage {
  background-color: #0b0b0a;
  border-bottom: 1px solid var(--border-subtle);
}

.video-player {
  width: 100%;
  aspect-ratio: 16 / 9;
  display: block;
  border: 0;
  background-color: #0b0b0a;
}

.spec-stage {
  padding: 1.4rem clamp(1.35rem, 2.8vw, 2rem);
  background-color: #141412;
  border-top: 1px solid var(--border-subtle);
}

.spec-stage-label {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  color: var(--accent);
  margin-bottom: 0.75rem;
}

.spec-stage-lines {
  list-style: none;
  display: grid;
  gap: 0.38rem;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.modal-body {
  padding: clamp(1.35rem, 2.8vw, 2rem);
  display: flex;
  flex-direction: column;
  gap: 1.45rem;
}

.modal-title {
  font-family: var(--font-display);
  font-size: clamp(1.7rem, 3vw, 2.15rem);
  font-weight: 400;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  line-height: 1.15;
}

.modal-subtitle {
  margin-top: 0.25rem;
  font-size: 0.95rem;
  color: var(--text-secondary);
}

.modal-specs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  padding: 1rem 0;
  border-top: 1px solid var(--border-subtle);
  border-bottom: 1px solid var(--border-subtle);
}

.spec-cell dt {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.spec-cell dd {
  margin-top: 0.25rem;
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--text-primary);
}

.modal-section-heading {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin-bottom: 0.55rem;
}

.modal-overview {
  color: var(--text-secondary);
  font-size: 0.94rem;
  line-height: 1.68;
}

.modal-highlights {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.48rem;
}

.modal-highlights li {
  position: relative;
  padding-left: 1.05rem;
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.58;
}

.modal-highlights li::before {
  content: '–';
  position: absolute;
  left: 0;
  top: 0;
  color: var(--text-muted);
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.85rem;
  padding: 0.95rem 1.35rem;
  border-top: 1px solid var(--border-subtle);
}

.modal-links,
.modal-switcher {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.52rem 0.78rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 500;
}

.switch-btn:hover {
  background-color: var(--bg-elevated);
  border-color: var(--border-medium);
  color: var(--text-primary);
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .modal-specs {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
}
</style>

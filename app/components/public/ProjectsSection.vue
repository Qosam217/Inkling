<script setup lang="ts">
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from '@lucide/vue'
import type { ProjectItem } from '~/data/types'

const props = withDefaults(
  defineProps<{
    id?: string
    index?: string
    kicker?: string
    title?: string
    subtitle?: string
    projects: ProjectItem[]
  }>(),
  {
    id: 'projects',
    index: '03',
    kicker: 'PROJECTS',
    title: 'Selected Work',
    subtitle: 'Slide horizontally to browse previews. Click any card to inspect architecture notes and details.',
  },
)

const emit = defineEmits<{
  'select-project': [project: ProjectItem]
}>()

const trackRef = ref<HTMLElement | null>(null)
const activeIndex = ref(0)

const isDragging = ref(false)
let dragStartX = 0
let dragStartScrollLeft = 0
let dragMoved = false

const formattedActive = computed(() =>
  props.projects.length ? String(activeIndex.value + 1).padStart(2, '0') : '00',
)
const formattedTotal = computed(() => String(props.projects.length).padStart(2, '0'))

function getSlideStride() {
  const track = trackRef.value
  if (!track) return 560
  const firstCard = track.querySelector('.project-slide') as HTMLElement | null
  if (!firstCard) return 560
  const styles = window.getComputedStyle(track)
  const gap = parseFloat(styles.columnGap || styles.gap || '24')
  return firstCard.getBoundingClientRect().width + gap
}

function updateActiveIndex() {
  const track = trackRef.value
  if (!track || !props.projects.length) return
  const stride = getSlideStride()
  if (stride <= 0) return

  const maxScroll = track.scrollWidth - track.clientWidth
  if (maxScroll > 0 && track.scrollLeft >= maxScroll - 8) {
    activeIndex.value = props.projects.length - 1
    return
  }

  const nextIdx = Math.round(track.scrollLeft / stride)
  activeIndex.value = Math.max(0, Math.min(props.projects.length - 1, nextIdx))
}

function scrollToSlide(index: number) {
  const track = trackRef.value
  if (!track || !props.projects.length) return
  const clamped = Math.max(0, Math.min(props.projects.length - 1, index))
  const stride = getSlideStride()
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  track.scrollTo({
    left: clamped * stride,
    behavior: prefersReduced ? 'auto' : 'smooth',
  })
  activeIndex.value = clamped
}

function goPrev() {
  if (!props.projects.length) return
  const target = activeIndex.value <= 0 ? props.projects.length - 1 : activeIndex.value - 1
  scrollToSlide(target)
}

function goNext() {
  if (!props.projects.length) return
  const target = activeIndex.value >= props.projects.length - 1 ? 0 : activeIndex.value + 1
  scrollToSlide(target)
}

function onPointerDown(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.button !== 0) return
  const track = trackRef.value
  if (!track) return
  isDragging.value = true
  dragMoved = false
  dragStartX = event.clientX
  dragStartScrollLeft = track.scrollLeft
}

function onPointerMove(event: PointerEvent) {
  if (!isDragging.value || !trackRef.value) return
  const deltaX = event.clientX - dragStartX
  if (Math.abs(deltaX) > 6) {
    dragMoved = true
  }
  trackRef.value.scrollLeft = dragStartScrollLeft - deltaX
}

function onPointerUp() {
  if (!isDragging.value) return
  isDragging.value = false
  setTimeout(() => {
    dragMoved = false
  }, 40)
}

function handleCardClick(project: ProjectItem) {
  if (dragMoved) return
  emit('select-project', project)
}

onMounted(() => {
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('resize', updateActiveIndex)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('resize', updateActiveIndex)
})
</script>

<template>
  <section :id="id" class="section projects-section" :aria-labelledby="`${id}-heading`">
    <div class="section-header">
      <div>
        <p class="section-kicker">
          <span class="section-kicker-index">{{ index }}</span>
          <span>{{ kicker }}</span>
        </p>
        <h2 :id="`${id}-heading`" class="section-title">{{ title }}</h2>
        <p class="section-subtitle">{{ subtitle }}</p>
      </div>

      <div v-if="projects.length" class="slider-controls">
        <span class="slide-counter" aria-live="polite">
          <strong class="counter-current">{{ formattedActive }}</strong>
          <span class="counter-sep">/</span>
          <span>{{ formattedTotal }}</span>
        </span>
      </div>
    </div>

    <div v-if="!projects.length" class="projects-empty">
      <p>No published entries in this section yet.</p>
    </div>

    <template v-else>
      <div class="slider-stage">
        <button
          v-if="projects.length > 1"
          type="button"
          class="arrow-btn arrow-btn-prev"
          aria-label="Previous project"
          @click="goPrev"
        >
          <ChevronLeft :size="18" :stroke-width="1.8" />
        </button>

        <div
          ref="trackRef"
          class="projects-track"
          :class="{ 'is-dragging': isDragging }"
          role="region"
          aria-label="Projects horizontal slider"
          tabindex="0"
          @scroll.passive="updateActiveIndex"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @keydown.left.prevent="goPrev"
          @keydown.right.prevent="goNext"
        >
        <article
          v-for="project in projects"
          :key="project.id"
          :id="`project-card-${project.id}`"
          class="project-slide"
          role="button"
          tabindex="0"
          :aria-label="`Open details for ${project.title}`"
          @click="handleCardClick(project)"
          @keydown.enter.prevent="handleCardClick(project)"
          @keydown.space.prevent="handleCardClick(project)"
        >
          <div v-if="project.image" class="slide-media">
            <img
              :src="project.image"
              :alt="`${project.title} preview`"
              class="slide-image"
              loading="lazy"
              draggable="false"
            />
            <span v-if="project.videoDuration" class="media-duration">
              <Play :size="10" :stroke-width="2" fill="currentColor" aria-hidden="true" />
              <span>{{ project.videoDuration }}</span>
            </span>
          </div>

          <div class="slide-body">
            <div class="slide-meta">
              <span class="slide-category">{{ project.category }}</span>
              <span class="slide-year">{{ project.year }}</span>
            </div>

            <div class="slide-heading-row">
              <div>
                <h3 class="slide-title">{{ project.title }}</h3>
                <p class="slide-subtitle">{{ project.subtitle }}</p>
              </div>
              <ArrowUpRight :size="18" :stroke-width="1.75" class="slide-open-icon" aria-hidden="true" />
            </div>

            <p class="slide-description">{{ project.shortDescription }}</p>

            <ul class="inline-meta-list slide-tags">
              <li v-for="tech in project.techStack.slice(0, 4)" :key="tech">
                {{ tech }}
              </li>
              <li v-if="project.techStack.length > 4">
                +{{ project.techStack.length - 4 }}
              </li>
            </ul>
          </div>

          <!-- <div v-if="!project.image" class="slide-spec-banner" aria-hidden="true">
            <div class="spec-banner-top">
              <span class="spec-index">{{ project.index }}</span>
              <span class="spec-badge">{{ project.category }}</span>
            </div>
            <ul v-if="project.specLines?.length" class="spec-lines">
              <li v-for="(line, lIdx) in project.specLines" :key="lIdx">
                {{ line }}
              </li>
            </ul>
          </div> -->
        </article>
        </div>

        <button
          v-if="projects.length > 1"
          type="button"
          class="arrow-btn arrow-btn-next"
          aria-label="Next project"
          @click="goNext"
        >
          <ChevronRight :size="18" :stroke-width="1.8" />
        </button>
      </div>

      <div class="slider-dots" role="tablist" aria-label="Choose project slide">
        <button
          v-for="(project, idx) in projects"
          :key="project.id"
          type="button"
          role="tab"
          class="slider-dot"
          :class="{ 'is-active': activeIndex === idx }"
          :aria-selected="activeIndex === idx"
          :aria-label="`Show ${project.title}`"
          @click="scrollToSlide(idx)"
        ></button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.projects-empty {
  padding: 2.5rem;
  border-radius: var(--radius-md);
  border: 1px dashed var(--border-medium);
  color: var(--text-muted);
  font-size: 0.9rem;
}

.slider-controls {
  display: inline-flex;
  align-items: center;
  gap: 0.9rem;
}

.slide-counter {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-variant-numeric: tabular-nums;
}

.counter-current {
  color: var(--text-primary);
  font-weight: 500;
}

.counter-sep {
  opacity: 0.45;
}

.slider-stage {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.arrow-btn {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-pill);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-medium);
  color: var(--text-secondary);
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.12s var(--ease-out);
}

.arrow-btn:hover {
  background-color: var(--bg-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.arrow-btn:active {
  transform: scale(0.95);
}

.projects-track {
  flex: 1;
  min-width: 0;
  display: flex;
  gap: 1.5rem;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  padding: 0.25rem 0.15rem;
  cursor: grab;
  scrollbar-width: none;
}

.projects-track::-webkit-scrollbar {
  display: none;
}

.projects-track.is-dragging {
  cursor: grabbing;
  scroll-snap-type: none;
  scroll-behavior: auto;
  user-select: none;
}

.project-slide {
  flex: 0 0 min(78%, 540px);
  scroll-snap-align: start;
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: border-color 0.22s ease, background-color 0.22s ease;
}

.project-slide:hover {
  border-color: var(--border-strong);
  background-color: var(--bg-elevated);
}

.slide-media {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background-color: #0b0b0a;
  border-bottom: 1px solid var(--border-subtle);
}

.slide-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.media-duration {
  position: absolute;
  bottom: 0.75rem;
  right: 0.75rem;
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  padding: 0.28rem 0.55rem;
  border-radius: var(--radius-sm);
  background-color: rgba(17, 17, 16, 0.88);
  border: 1px solid var(--border-medium);
  color: var(--text-primary);
}

.slide-spec-banner {
  padding: 1.25rem 1.45rem;
  background: linear-gradient(180deg, #171715 0%, #141412 100%);
  border-top: 1px solid var(--border-subtle);
  min-height: 152px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1rem;
}

.spec-banner-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.spec-index {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--accent);
}

.spec-badge {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.spec-lines {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  line-height: 1.45;
  color: var(--text-secondary);
}

.slide-body {
  padding: clamp(1.2rem, 2.2vw, 1.5rem);
  display: flex;
  flex-direction: column;
  flex: 1;
}

.slide-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  font-family: var(--font-mono);
  font-size: 0.73rem;
  margin-bottom: 0.5rem;
}

.slide-category {
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.slide-year {
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.slide-heading-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.slide-title {
  font-family: var(--font-display);
  font-size: clamp(1.35rem, 2.2vw, 1.6rem);
  font-weight: 400;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  line-height: 1.18;
}

.slide-subtitle {
  margin-top: 0.22rem;
  font-size: 0.87rem;
  color: var(--text-secondary);
}

.slide-open-icon {
  flex-shrink: 0;
  margin-top: 0.2rem;
  color: var(--text-muted);
  transition: transform 0.2s var(--ease-out), color 0.2s ease;
}

.project-slide:hover .slide-open-icon {
  transform: translate(2px, -2px);
  color: var(--text-primary);
}

.slide-description {
  margin-top: 0.85rem;
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.6;
}

.slide-tags {
  margin-top: auto;
  padding-top: 1.15rem;
  border-top: 1px solid var(--border-subtle);
}

.slider-dots {
  margin-top: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
}

.slider-dot {
  height: 3px;
  width: 20px;
  border-radius: var(--radius-pill);
  background-color: var(--border-medium);
  transition: width 0.25s var(--ease-out), background-color 0.2s ease;
}

.slider-dot.is-active {
  width: 40px;
  background-color: var(--text-primary);
}

@media (max-width: 768px) {
  .slider-stage {
    gap: 0.5rem;
  }

  .project-slide {
    flex: 0 0 88%;
  }

  .arrow-btn {
    width: 34px;
    height: 34px;
  }
}
</style>

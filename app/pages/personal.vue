<script setup lang="ts">
import FloatingSidebar from '~/components/public/FloatingSidebar.vue'
import GithubActivityWidget from '~/components/public/GithubActivityWidget.vue'
import SummarySection from '~/components/public/SummarySection.vue'
import { creativeWorks, personalProfile, personalSidebar, readingNotes } from '~/data/personal'

useHead({
  title: 'Personal — Qosam Imaduddin',
  meta: [
    {
      name: 'description',
      content: 'Personal profile, reading notes, creative 3D explorations, and static GitHub activity snapshot of Qosam Imaduddin.',
    },
  ],
})

const sectionIds = personalSidebar.map((i) => i.id)
const activeSection = ref(sectionIds[0] ?? 'summary')

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  activeSection.value = id
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
}

function updateActiveSectionOnScroll() {
  const viewportAnchor = window.innerHeight * 0.36
  let current = sectionIds[0] ?? 'summary'
  for (const id of sectionIds) {
    const el = document.getElementById(id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= viewportAnchor) {
      current = id
    }
  }
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48) {
    current = sectionIds[sectionIds.length - 1] ?? current
  }
  activeSection.value = current
}

onMounted(() => {
  updateActiveSectionOnScroll()
  window.addEventListener('scroll', updateActiveSectionOnScroll, { passive: true })
  window.addEventListener('resize', updateActiveSectionOnScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateActiveSectionOnScroll)
  window.removeEventListener('resize', updateActiveSectionOnScroll)
})
</script>

<template>
  <div>
    <FloatingSidebar
      :active-section="activeSection"
      :items="personalSidebar"
      @navigate="scrollToSection"
    />

    <main class="portfolio-shell">
      <SummarySection
        :profile="personalProfile"
        @explore="scrollToSection('reading')"
      />

      <section id="reading" class="section" aria-labelledby="reading-heading">
        <div class="section-header">
          <div>
            <p class="section-kicker">
              <span class="section-kicker-index">02</span>
              <span>READING NOTES</span>
            </p>
            <h2 id="reading-heading" class="section-title">Selected Books &amp; References</h2>
            <p class="section-subtitle">
              Short takeaways distilled from engineering, systems thinking, and physics references.
            </p>
          </div>
        </div>

        <ul class="reading-grid">
          <li v-for="note in readingNotes" :key="note.id" class="reading-card">
            <div class="reading-meta">
              <span class="reading-category">{{ note.category }}</span>
              <span class="reading-status">{{ note.status }}</span>
            </div>
            <h3 class="reading-title">{{ note.title }}</h3>
            <p class="reading-author">{{ note.author }}</p>
            <p class="reading-takeaway">{{ note.takeaway }}</p>
          </li>
        </ul>
      </section>

      <section id="creative" class="section" aria-labelledby="creative-heading">
        <div class="section-header">
          <div>
            <p class="section-kicker">
              <span class="section-kicker-index">03</span>
              <span>CREATIVE &amp; 3D</span>
            </p>
            <h2 id="creative-heading" class="section-title">Visual &amp; Spatial Explorations</h2>
            <p class="section-subtitle">
              Non-commercial experiments across 3D modeling, interface craft, and technical diagramming.
            </p>
          </div>
        </div>

        <div class="creative-grid">
          <article v-for="work in creativeWorks" :key="work.id" class="creative-card">
            <div class="creative-top">
              <span class="creative-index">{{ work.index }}</span>
              <span class="creative-year">{{ work.year }}</span>
            </div>
            <h3 class="creative-title">{{ work.title }}</h3>
            <p class="creative-medium">{{ work.medium }}</p>
            <p class="creative-desc">{{ work.description }}</p>
            <ul class="inline-meta-list creative-tools">
              <li v-for="tool in work.tools" :key="tool">{{ tool }}</li>
            </ul>
          </article>
        </div>
      </section>

      <GithubActivityWidget
        id="activity"
        index="04"
        kicker="GITHUB ACTIVITY"
        title="Daily Build Cadence"
        subtitle="Shared static snapshot from Qosam217 — updated every 24 hours with zero runtime DB queries."
      />

      <footer class="site-footer">
        <span class="footer-brand">© {{ new Date().getFullYear() }} {{ personalProfile.name }}</span>
        <span class="footer-meta">Personal Track · Static Prerendered</span>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.reading-grid {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.15rem;
}

.reading-card,
.creative-card {
  display: flex;
  flex-direction: column;
  padding: 1.4rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.reading-meta,
.creative-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  margin-bottom: 0.65rem;
}

.reading-category,
.creative-index {
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.reading-status,
.creative-year {
  color: var(--text-muted);
}

.reading-title,
.creative-title {
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 400;
  color: var(--text-primary);
  line-height: 1.25;
}

.reading-author,
.creative-medium {
  margin-top: 0.25rem;
  font-size: 0.84rem;
  color: var(--text-muted);
}

.reading-takeaway,
.creative-desc {
  margin-top: 0.8rem;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-secondary);
}

.creative-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.15rem;
}

.creative-tools {
  margin-top: auto;
  padding-top: 1rem;
  border-top: 1px solid var(--border-subtle);
}
</style>

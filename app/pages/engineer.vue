<script setup lang="ts">
import FloatingSidebar from '~/components/public/FloatingSidebar.vue'
import ProjectModal from '~/components/public/ProjectModal.vue'
import ProjectsSection from '~/components/public/ProjectsSection.vue'
import SummarySection from '~/components/public/SummarySection.vue'
import TimelineSection from '~/components/public/TimelineSection.vue'
import {
  engineeringEducation,
  engineeringExperience,
  engineeringProfile,
  engineeringProjects,
  engineeringSidebar,
} from '~/data/engineering'
import type { ProjectItem } from '~/data/types'

useHead({
  title: 'Engineering — Qosam Imaduddin',
  meta: [
    {
      name: 'description',
      content: 'Nuclear engineering, Monte Carlo simulation, thermal hydraulics, and sustainable energy analysis portfolio of Qosam Imaduddin.',
    },
  ],
})

const sectionIds = engineeringSidebar.map((i) => i.id)
const activeSection = ref(sectionIds[0] ?? 'summary')
const selectedProjectIndex = ref<number | null>(null)

const selectedProject = computed<ProjectItem | null>(() => {
  if (selectedProjectIndex.value === null) return null
  return engineeringProjects[selectedProjectIndex.value] ?? null
})

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  activeSection.value = id
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
}

function openProjectModal(project: ProjectItem) {
  const idx = engineeringProjects.findIndex((p) => p.id === project.id)
  selectedProjectIndex.value = idx >= 0 ? idx : 0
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
      :items="engineeringSidebar"
      @navigate="scrollToSection"
    />

    <main class="portfolio-shell">
      <SummarySection
        :profile="engineeringProfile"
        @explore="scrollToSection('projects')"
      />

      <ProjectsSection
        id="projects"
        index="02"
        kicker="STUDIES & MODELING"
        title="Engineering Analysis"
        subtitle="Selected quantitative studies across reactor physics, thermal hydraulics, and energy system analysis."
        :projects="engineeringProjects"
        @select-project="openProjectModal"
      />

      <TimelineSection
        id="experience"
        index="03"
        kicker="RESEARCH & TEACHING"
        title="Research Roles"
        subtitle="Energy systems research and computational laboratory assistance during undergraduate study."
        :items="engineeringExperience"
      />

      <TimelineSection
        id="education"
        index="04"
        kicker="ACADEMIC"
        title="Education"
        subtitle="Formal training in nuclear engineering, radiation safety, and measurement systems."
        :items="engineeringEducation"
      />

      <footer class="site-footer">
        <span class="footer-brand">© {{ new Date().getFullYear() }} {{ engineeringProfile.name }}</span>
        <span class="footer-meta">Engineering Track · Static Prerendered</span>
      </footer>
    </main>

    <ProjectModal
      :project="selectedProject"
      :has-multiple="engineeringProjects.length > 1"
      @close="selectedProjectIndex = null"
      @prev="selectedProjectIndex = selectedProjectIndex === null ? null : (selectedProjectIndex - 1 + engineeringProjects.length) % engineeringProjects.length"
      @next="selectedProjectIndex = selectedProjectIndex === null ? null : (selectedProjectIndex + 1) % engineeringProjects.length"
    />
  </div>
</template>

<script setup lang="ts">
import FloatingSidebar from '~/components/public/FloatingSidebar.vue'
import GithubActivityWidget from '~/components/public/GithubActivityWidget.vue'
import ProjectModal from '~/components/public/ProjectModal.vue'
import ProjectsSection from '~/components/public/ProjectsSection.vue'
import SummarySection from '~/components/public/SummarySection.vue'
import TimelineSection from '~/components/public/TimelineSection.vue'
import {
  programmerEducation,
  programmerExperiences,
  programmerProfile,
  programmerProjects,
  programmerSidebar,
} from '~/data/programmer'
import type { ProjectItem } from '~/data/types'

useHead({
  title: 'Programmer — Qosam Imaduddin',
  meta: [
    {
      name: 'description',
      content: 'Software engineering portfolio of Qosam Imaduddin — ASP.NET MVC, .NET APIs, Java Spring Boot, Node.js microservices, and hybrid web architecture.',
    },
  ],
})

const sectionIds = programmerSidebar.map((i) => i.id)
const activeSection = ref(sectionIds[0] ?? 'summary')
const selectedProjectIndex = ref<number | null>(null)

const selectedProject = computed<ProjectItem | null>(() => {
  if (selectedProjectIndex.value === null) return null
  return programmerProjects[selectedProjectIndex.value] ?? null
})

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  activeSection.value = id
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
}

function openProjectModal(project: ProjectItem) {
  const idx = programmerProjects.findIndex((p) => p.id === project.id)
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
      :items="programmerSidebar"
      @navigate="scrollToSection"
    />

    <main class="portfolio-shell">
      <SummarySection
        :profile="programmerProfile"
        @explore="scrollToSection('projects')"
      />

      <TimelineSection
        id="experience"
        index="02"
        kicker="EXPERIENCE"
        title="Career Timeline"
        subtitle="Enterprise full-stack and backend engineering roles progressing from current work down to earlier foundations."
        :items="programmerExperiences"
      />

      <ProjectsSection
        id="projects"
        index="03"
        kicker="PROJECTS"
        title="Summary Systems"
        subtitle="Click to see more detail about project across healthcare IT, microservices, and hybrid web architecture."
        :projects="programmerProjects"
        @select-project="openProjectModal"
      />

      <GithubActivityWidget
        id="activity"
        index="04"
        kicker="GITHUB ACTIVITY"
        title="Shipping Consistency"
        subtitle="Anonymized daily metrics from personal Github generated every 24 hours by GitHub Actions into a static JSON file."
      />

      <TimelineSection
        id="education"
        index="05"
        kicker="EDUCATION"
        title="Academic Background"
        subtitle="Quantitative engineering training and earlier foundations, ordered from newest to earliest."
        :items="programmerEducation"
      />

      <footer class="site-footer">
        <span class="footer-brand">© {{ new Date().getFullYear() }} {{ programmerProfile.name }}</span>
        <span class="footer-meta">Programmer Track · Static Prerendered</span>
      </footer>
    </main>

    <ProjectModal
      :project="selectedProject"
      :has-multiple="programmerProjects.length > 1"
      @close="selectedProjectIndex = null"
      @prev="selectedProjectIndex = selectedProjectIndex === null ? null : (selectedProjectIndex - 1 + programmerProjects.length) % programmerProjects.length"
      @next="selectedProjectIndex = selectedProjectIndex === null ? null : (selectedProjectIndex + 1) % programmerProjects.length"
    />
  </div>
</template>

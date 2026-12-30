<script setup lang="ts">
useHead({
  title: 'Qosam Imaduddin — Portfolio Hub',
})

const tracks = [
  {
    index: '01',
    to: '/engineering',
    title: 'Engineering',
    subtitle: 'Nuclear engineering, Monte Carlo simulations, and energy analysis.',
  },
  {
    index: '02',
    to: '/programmer',
    title: 'Programmer',
    subtitle: 'Full-stack systems (.NET, Java, Node.js), local-first & web architecture.',
  },
  {
    index: '03',
    to: '/personal',
    title: 'Personal',
    subtitle: 'Profile notes, reading log, and creative/3D explorations.',
  },
]
</script>

<template>
  <main class="portfolio-shell">
    <section class="section">
      <p class="section-kicker">
        <span class="section-kicker-index">00</span>
        <span>PORTFOLIO HUB</span>
      </p>
      <h1 class="section-title">Qosam Imaduddin</h1>
      <p class="section-subtitle">
        Static multi-portfolio hub (prerendered, zero database). Full editorial views will be built in Fase 1.
      </p>

      <nav class="hub-grid" aria-label="Portfolio sections">
        <NuxtLink v-for="track in tracks" :key="track.to" :to="track.to" class="hub-card">
          <span class="hub-index">{{ track.index }}</span>
          <h2 class="hub-card-title">{{ track.title }}</h2>
          <p class="hub-card-subtitle">{{ track.subtitle }}</p>
        </NuxtLink>
      </nav>
    </section>
  </main>
</template>

<style scoped>
.hub-grid {
  margin-top: 2.5rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.25rem;
}

.hub-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.5rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  transition: border-color 0.2s var(--ease-out), background-color 0.2s var(--ease-out);
}

.hub-card:hover {
  border-color: var(--border-strong);
  background-color: var(--bg-elevated);
}

.hub-index {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--accent);
}

.hub-card-title {
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 400;
  color: var(--text-primary);
}

.hub-card-subtitle {
  font-size: 0.9rem;
  color: var(--text-secondary);
}
</style>

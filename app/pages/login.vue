<script setup lang="ts">
useHead({
  title: 'Studio Login',
  meta: [
    { name: 'robots', content: 'noindex, nofollow, noarchive' },
  ],
})
</script>

<template>
  <main class="portfolio-shell login-shell">
    <section class="section login-panel">
      <p class="section-kicker">
        <span class="section-kicker-index">PRIVATE</span>
        <span>STUDIO ACCESS</span>
      </p>
      <h1 class="section-title">Admin Sign In</h1>
      <p class="section-subtitle">
        Restricted single-admin area. Public registration is disabled. Server-side cookie authentication will be wired in Fase 3.
      </p>
      <div class="scaffold-actions">
        <NuxtLink to="/" class="btn btn-secondary">Return to Public Site</NuxtLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
}

.login-panel {
  max-width: 520px;
}

.scaffold-actions {
  margin-top: 2rem;
}
</style>

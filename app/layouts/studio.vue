<script setup lang="ts">
useHead({
  meta: [
    { name: 'robots', content: 'noindex, nofollow, noarchive' },
  ],
})

const route = useRoute()
const signingOut = ref(false)

const navItems = [
  { to: '/studio', label: 'Overview' },
  { to: '/studio/posts', label: 'Posts' },
  { to: '/studio/maintenance', label: 'Maintenance' },
]

function isActive(path: string) {
  if (path === '/studio') return route.path === '/studio'
  return route.path.startsWith(path)
}

async function signOut() {
  signingOut.value = true
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
    await navigateTo('/login')
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="studio-app">
    <header class="studio-header">
      <div class="studio-header-inner">
        <div class="studio-brand-row">
          <NuxtLink to="/studio" class="studio-brand">
            <span class="studio-dot" aria-hidden="true"></span>
            <span>Private Studio</span>
          </NuxtLink>
          <span class="studio-badge">NOINDEX · ADMIN</span>
        </div>

        <nav class="studio-nav" aria-label="Studio navigation">
          <NuxtLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="studio-nav-link"
            :class="{ 'is-active': isActive(item.to) }"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>

        <div class="studio-actions">
          <NuxtLink to="/" class="studio-util-link">Public Site</NuxtLink>
          <button type="button" class="btn btn-secondary studio-logout" :disabled="signingOut" @click="signOut">
            {{ signingOut ? 'Signing out…' : 'Sign Out' }}
          </button>
        </div>
      </div>
    </header>

    <main class="studio-main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.studio-app {
  min-height: 100vh;
  background-color: var(--bg-base);
}

.studio-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background-color: rgba(17, 17, 16, 0.94);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border-medium);
}

.studio-header-inner {
  max-width: 1240px;
  margin: 0 auto;
  padding: 0.85rem 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
}

.studio-brand-row {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
}

.studio-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-display);
  font-size: 1.15rem;
  color: var(--text-primary);
}

.studio-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--accent);
}

.studio-badge {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  letter-spacing: 0.08em;
  padding: 0.22rem 0.45rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  color: var(--accent);
}

.studio-nav {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.studio-nav-link {
  padding: 0.42rem 0.8rem;
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--text-muted);
}

.studio-nav-link:hover {
  color: var(--text-primary);
  background-color: var(--bg-elevated);
}

.studio-nav-link.is-active {
  color: var(--text-primary);
  background-color: var(--bg-hover);
}

.studio-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
}

.studio-util-link {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--text-muted);
}

.studio-util-link:hover {
  color: var(--text-primary);
}

.studio-logout {
  padding: 0.45rem 0.85rem;
  font-size: 0.78rem;
}

.studio-main {
  max-width: 1240px;
  margin: 0 auto;
  padding: 2rem 24px 4rem;
}
</style>

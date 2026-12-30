<script setup lang="ts">
const route = useRoute()

const navLinks = [
  { to: '/engineering', label: 'Engineering' },
  { to: '/programmer', label: 'Programmer' },
  { to: '/personal', label: 'Personal' },
]

function isActive(path: string) {
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<template>
  <header class="top-nav">
    <div class="top-nav-inner">
      <NuxtLink to="/" class="top-nav-brand">
        <span class="brand-mark" aria-hidden="true"></span>
        <span>Qosam Imaduddin</span>
      </NuxtLink>

      <nav class="top-nav-links" aria-label="Primary portfolio navigation">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="top-nav-link"
          :class="{ 'is-active': isActive(link.to) }"
          :aria-current="isActive(link.to) ? 'page' : undefined"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.top-nav {
  position: sticky;
  top: 0;
  z-index: 30;
  background-color: rgba(17, 17, 16, 0.88);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border-subtle);
}

.top-nav-inner {
  width: 100%;
  max-width: calc(var(--container-max) + 148px);
  margin: 0 auto;
  padding: 0.85rem 112px 0.85rem 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
}

.top-nav-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  font-family: var(--font-display);
  font-size: 1.05rem;
  color: var(--text-primary);
  white-space: nowrap;
}

.brand-mark {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--accent);
}

.top-nav-links {
  display: inline-flex;
  align-items: center;
  gap: 1.35rem;
}

.top-nav-link {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  transition: color 0.16s ease;
  white-space: nowrap;
}

.top-nav-link:hover {
  color: var(--text-primary);
}

.top-nav-link.is-active {
  color: var(--accent);
}

@media (max-width: 960px) {
  .top-nav-inner {
    padding: 0.85rem 88px 0.85rem 28px;
  }
}

@media (max-width: 768px) {
  .top-nav-inner {
    padding: 0.8rem 20px;
    gap: 0.75rem;
  }

  .top-nav-links {
    gap: 0.9rem;
  }

  .top-nav-link {
    font-size: 0.72rem;
  }
}
</style>

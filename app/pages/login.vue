<script setup lang="ts">
useHead({
  title: 'Studio Login',
  meta: [
    { name: 'robots', content: 'noindex, nofollow, noarchive' },
  ],
})

const email = ref('')
const password = ref('')
const errorMessage = ref('')
const submitting = ref(false)

async function handleLogin() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: {
        email: email.value,
        password: password.value,
      },
    })
    await navigateTo('/studio', { external: true })
  } catch (err: unknown) {
    const message = (err as { data?: { statusMessage?: string }; statusMessage?: string })?.data?.statusMessage
      || (err as { statusMessage?: string })?.statusMessage
      || 'Unable to sign in. Check credentials and server configuration.'
    errorMessage.value = message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="portfolio-shell login-shell">
    <section class="login-card" aria-labelledby="login-heading">
      <p class="section-kicker">
        <span class="section-kicker-index">PRIVATE</span>
        <span>SINGLE-ADMIN STUDIO</span>
      </p>
      <h1 id="login-heading" class="login-title">Sign In</h1>
      <p class="login-subtitle">
        Restricted workspace for private thoughts, research notes, datasets, and project maintenance tracking.
      </p>

      <form class="login-form" novalidate @submit.prevent="handleLogin">
        <div class="field">
          <label for="login-email">Email</label>
          <input
            id="login-email"
            v-model="email"
            type="email"
            name="email"
            autocomplete="email"
            required
            placeholder="admin@example.com"
          />
        </div>

        <div class="field">
          <label for="login-password">Password</label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            name="password"
            autocomplete="current-password"
            required
            placeholder="••••••••••••"
          />
        </div>

        <p v-if="errorMessage" class="login-error" role="alert">
          {{ errorMessage }}
        </p>

        <button type="submit" class="btn btn-primary login-submit" :disabled="submitting">
          {{ submitting ? 'Verifying…' : 'Enter Studio' }}
        </button>
      </form>

      <div class="login-footer">
        <NuxtLink to="/" class="back-link">← Return to public site</NuxtLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-shell {
  min-height: calc(100vh - 64px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding-right: 40px;
}

.login-card {
  width: 100%;
  max-width: 440px;
  padding: clamp(1.75rem, 4vw, 2.5rem);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-medium);
}

.login-title {
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-weight: 400;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.login-subtitle {
  margin-top: 0.65rem;
  font-size: 0.9rem;
  line-height: 1.58;
  color: var(--text-secondary);
}

.login-form {
  margin-top: 1.75rem;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field label {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.field input {
  padding: 0.72rem 0.9rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-medium);
  background-color: var(--bg-base);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: 0.92rem;
}

.field input:focus {
  outline: none;
  border-color: var(--accent);
}

.login-error {
  padding: 0.65rem 0.85rem;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(220, 100, 100, 0.45);
  background-color: rgba(220, 100, 100, 0.1);
  color: #f0b4b4;
  font-size: 0.84rem;
}

.login-submit {
  width: 100%;
  margin-top: 0.25rem;
}

.login-submit:disabled {
  opacity: 0.6;
  cursor: wait;
}

.login-footer {
  margin-top: 1.5rem;
  padding-top: 1.1rem;
  border-top: 1px solid var(--border-subtle);
}

.back-link {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--text-muted);
}

.back-link:hover {
  color: var(--text-primary);
}
</style>

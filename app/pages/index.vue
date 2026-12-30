<script setup lang="ts">
import { ArrowUpRight, Mail, MapPin } from '@lucide/vue'
import { hubProfile, portfolioTracks } from '~/data/hub'

useHead({
  title: 'Qosam Imaduddin — Multi-Domain Portfolio',
  meta: [
    {
      name: 'description',
      content: 'Multi-domain static portfolio of Qosam Imaduddin covering Nuclear Engineering, Software Engineering, and Personal Notes.',
    },
  ],
})
</script>

<template>
  <main class="portfolio-shell hub-shell">
    <section class="section hub-hero" aria-labelledby="hub-heading">
      <div class="hub-grid-hero">
        <div class="hub-intro">
          <p class="section-kicker">
            <span class="section-kicker-index">00</span>
            <span>{{ hubProfile.eyebrow }}</span>
          </p>
          <h1 id="hub-heading" class="hub-name">{{ hubProfile.name }}</h1>
          <p class="hub-tagline">{{ hubProfile.tagline }}</p>
          <p class="hub-copy">{{ hubProfile.intro }}</p>

          <p class="hub-location">
            <MapPin :size="14" :stroke-width="1.8" aria-hidden="true" />
            <span>{{ hubProfile.location }}</span>
          </p>

          <div class="hub-socials" aria-label="Social links">
            <a
              v-for="social in hubProfile.socials"
              :key="social.id"
              :href="social.href"
              :target="social.id === 'email' ? undefined : '_blank'"
              :rel="social.id === 'email' ? undefined : 'noopener noreferrer'"
              class="btn btn-secondary hub-social-btn"
            >
              <Mail v-if="social.id === 'email'" :size="14" :stroke-width="1.8" />
              <span>{{ social.label }}</span>
            </a>
          </div>
        </div>

        <figure class="hub-portrait-wrap">
          <div class="hub-portrait-frame">
            <img
              :src="hubProfile.portrait"
              :alt="hubProfile.portraitAlt"
              width="360"
              height="480"
              loading="eager"
            />
          </div>
          <figcaption class="hub-portrait-caption">{{ hubProfile.portraitCaption }}</figcaption>
        </figure>
      </div>
    </section>

    <section class="section" aria-labelledby="tracks-heading">
      <div class="section-header">
        <div>
          <p class="section-kicker">
            <span class="section-kicker-index">01</span>
            <span>PORTFOLIO TRACKS</span>
          </p>
          <h2 id="tracks-heading" class="section-title">Choose a Focus Area</h2>
          <p class="section-subtitle">
            Each view is statically prerendered with zero database dependencies and tailored to one domain.
          </p>
        </div>
      </div>

      <nav class="tracks-grid" aria-label="Portfolio tracks">
        <NuxtLink
          v-for="track in portfolioTracks"
          :key="track.to"
          :to="track.to"
          class="track-card"
        >
          <div class="track-top">
            <span class="track-index">{{ track.index }}</span>
            <span class="track-label">{{ track.label }}</span>
            <ArrowUpRight :size="18" :stroke-width="1.75" class="track-arrow" aria-hidden="true" />
          </div>

          <h3 class="track-title">{{ track.title }}</h3>
          <p class="track-desc">{{ track.description }}</p>

          <ul class="inline-meta-list track-focus">
            <li v-for="item in track.focus" :key="item">{{ item }}</li>
          </ul>
        </NuxtLink>
      </nav>
    </section>

    <footer class="site-footer">
      <span class="footer-brand">© {{ new Date().getFullYear() }} {{ hubProfile.name }}</span>
      <span class="footer-meta">Static Hybrid Platform · Zero DB Public Routes</span>
    </footer>
  </main>
</template>

<style scoped>
.hub-shell {
  padding-right: 40px;
}

.hub-hero {
  padding-top: clamp(3rem, 6vw, 5.25rem);
}

.hub-grid-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(220px, 280px);
  gap: clamp(2rem, 5vw, 4rem);
  align-items: center;
}

.hub-name {
  font-family: var(--font-display);
  font-size: clamp(2.8rem, 6vw, 4.6rem);
  font-weight: 400;
  line-height: 1.02;
  letter-spacing: -0.03em;
  color: var(--text-primary);
}

.hub-tagline {
  margin-top: 1.15rem;
  font-size: clamp(1.08rem, 1.7vw, 1.28rem);
  line-height: 1.48;
  color: var(--text-primary);
  max-width: 48ch;
}

.hub-copy {
  margin-top: 0.9rem;
  font-size: 0.95rem;
  line-height: 1.65;
  color: var(--text-secondary);
  max-width: 54ch;
}

.hub-location {
  margin-top: 1rem;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--text-muted);
}

.hub-socials {
  margin-top: 1.65rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.hub-social-btn {
  padding: 0.58rem 1rem;
  font-size: 0.82rem;
}

.hub-portrait-wrap {
  margin: 0;
}

.hub-portrait-frame {
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
  aspect-ratio: 3 / 4;
}

.hub-portrait-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  filter: contrast(1.02) saturate(0.92);
}

.hub-portrait-caption {
  margin-top: 0.65rem;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--text-muted);
}

.tracks-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.25rem;
}

.track-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.65rem;
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  transition: border-color 0.2s var(--ease-out), background-color 0.2s var(--ease-out), transform 0.2s var(--ease-out);
}

.track-card:hover {
  border-color: var(--border-strong);
  background-color: var(--bg-elevated);
  transform: translateY(-2px);
}

.track-top {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-family: var(--font-mono);
  font-size: 0.72rem;
}

.track-index {
  color: var(--accent);
}

.track-label {
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.track-arrow {
  margin-left: auto;
  color: var(--text-muted);
  transition: transform 0.2s var(--ease-out), color 0.2s ease;
}

.track-card:hover .track-arrow {
  color: var(--text-primary);
  transform: translate(2px, -2px);
}

.track-title {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 400;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.track-desc {
  font-size: 0.92rem;
  line-height: 1.62;
  color: var(--text-secondary);
}

.track-focus {
  margin-top: auto;
  padding-top: 1rem;
  border-top: 1px solid var(--border-subtle);
}

@media (max-width: 820px) {
  .hub-shell {
    padding-right: 20px;
  }

  .hub-grid-hero {
    grid-template-columns: 1fr;
  }

  .hub-portrait-frame {
    max-width: 260px;
    aspect-ratio: 4 / 5;
  }
}
</style>

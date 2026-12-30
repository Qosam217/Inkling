<script setup lang="ts">
import PortfolioTopNav from '~/components/public/PortfolioTopNav.vue'
</script>

<template>
  <div class="portfolio-app">
    <PortfolioTopNav />
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { icons, type IconName } from './icons'

/**
 * One line icon from the app set (icons.ts: Craftwork plus a few supplements), drawn
 * in currentColor so it takes the colour of the text around it.
 *
 * The bodies are static strings generated into this repo, never user input,
 * which is what makes v-html safe here.
 */
const props = withDefaults(
  defineProps<{
    name: IconName
    size?: number
    /** Stroke width in the icon's own 14px grid; 1 is the set's native weight. */
    strokeWidth?: number
  }>(),
  { size: 20, strokeWidth: 1.25 },
)

const icon = computed(() => icons[props.name] ?? icons.fallback)
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- static, repo-generated SVG, never user input -->
  <svg
    class="app-icon"
    :width="size"
    :height="size"
    :viewBox="icon.viewBox"
    fill="none"
    :stroke-width="strokeWidth"
    aria-hidden="true"
    focusable="false"
    v-html="icon.body"
  />
  <!-- eslint-enable vue/no-v-html -->
</template>

<style scoped>
.app-icon {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
</style>

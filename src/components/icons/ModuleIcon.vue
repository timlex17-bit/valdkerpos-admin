<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { getModuleIcon } from './moduleIcons'

/**
 * A module's icon in one of three treatments:
 * - `plain`: the bare glyph in the surrounding text colour (sidebar);
 * - `soft`: the glyph in brand colour on a pale brand tile (dashboard, Users);
 * - `solid`: the glyph in white on a solid brand tile.
 * `size` is the tile size; the glyph takes about 55% of it (all of it when
 * plain).
 */
const props = withDefaults(
  defineProps<{
    module: string
    size?: number
    variant?: 'solid' | 'soft' | 'plain'
  }>(),
  { size: 32, variant: 'solid' },
)

const name = computed(() => getModuleIcon(props.module))
const glyph = computed(() => (props.variant === 'plain' ? props.size : Math.round(props.size * 0.55)))
const tileStyle = computed(() =>
  props.variant === 'plain' ? undefined : { width: `${props.size}px`, height: `${props.size}px` },
)
</script>

<template>
  <span class="module-icon" :class="variant" :style="tileStyle" aria-hidden="true">
    <AppIcon :name="name" :size="glyph" />
  </span>
</template>

<style scoped>
.module-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.module-icon.soft,
.module-icon.solid {
  border-radius: var(--radius-sm);
}

.module-icon.soft {
  background: var(--brand-50);
  color: var(--brand-600);
}

.module-icon.solid {
  background: var(--brand-600);
  color: var(--text-on-brand);
}
</style>

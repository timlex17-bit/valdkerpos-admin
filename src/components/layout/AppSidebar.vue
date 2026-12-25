<script setup lang="ts">
import { computed, toRefs } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminMenuGroups, type MenuGroupConfig } from '@/utils/adminMenu'
import { canShowModule, getVisibleMenuItems } from '@/utils/moduleVisibility'
import type { PermissionUser } from '@/utils/menuPermissions'
import ModuleIcon from '@/components/icons/ModuleIcon.vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import { translatedGroupLabel, translatedModuleLabel } from '@/utils/menuLabels'

type Shop = {
  id: string | number
  name: string
}

type OpenGroups = Record<string, boolean>

interface Props {
  isCollapsed: boolean
  isMobileOpen: boolean
  /** Kept for the layout API; colours now follow <html data-theme>. */
  isDark: boolean
  openGroups: OpenGroups
  stockAlertCount: number
  pendingOrderCount: number
  shops: Shop[]
  currentShop: Shop | null
  currentUser: PermissionUser | null
  /** Name shown above "Admin panel"; the layout resolves it from the session. */
  shopName?: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'toggle-group', group: string): void
  (e: 'close-mobile'): void
  (e: 'toggle-collapse'): void
  (e: 'change-shop', shopId: string | number): void
}>()

const { t, te } = useI18n()

const {
  isCollapsed,
  isMobileOpen,
  openGroups,
  stockAlertCount,
  pendingOrderCount,
  shops,
  currentShop,
  currentUser,
} = toRefs(props)

const safeShops = computed<Shop[]>(() => shops.value ?? [])
const safeCurrentShop = computed<Shop | null>(() => currentShop.value ?? null)

/**
 * The shop this session is working in, shown at the top of the menu. The
 * layout's name wins because it also covers a session whose shop list never
 * arrived; the product name is only the last resort.
 */
const displayShopName = computed(
  () => props.shopName?.trim() || safeCurrentShop.value?.name?.trim() || 'Valora'
)

/** One shop is not a choice: the name above already says which one it is. */
const showShopSwitcher = computed(() => safeShops.value.length > 1)

// The dashboard is gated like every other module: a user the owner limited
// to, say, inventory does not get a Dashboard link that only answers
// "owner, admin, manager only".
const showDashboard = computed(() => canShowModule('dashboard', currentUser.value))

const visibleGroups = computed<MenuGroupConfig[]>(() =>
  adminMenuGroups
    .map((group) => ({
      ...group,
      items: getVisibleMenuItems(group.items, currentUser.value),
    }))
    .filter((group) => group.items.length > 0)
)

const menuLabel = (key: string, fallback: string) => translatedGroupLabel({ t, te }, key, fallback)
const itemLabel = (key: string, fallback: string) => translatedModuleLabel({ t, te }, key, fallback)

const menuBadge = (key: string) => {
  if (key === 'orders' && pendingOrderCount.value > 0) return pendingOrderCount.value
  if (key === 'inventory_counts' && stockAlertCount.value > 0) return stockAlertCount.value
  return 0
}

const handleShopChange = (event: Event) => {
  const target = event.target as HTMLSelectElement | null
  if (!target) return
  emit('change-shop', target.value)
}
</script>

<template>
  <aside
    class="sidebar"
    :class="{
      collapsed: isCollapsed,
      mobileOpen: isMobileOpen,
    }"
    :aria-label="t('menu.navigation')"
  >
    <div class="brand-box">
      <div class="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18">
          <path d="M4.2,5.2 L12,19.4 L19.8,5.2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>

      <!-- The shop's own name, where the product name used to be: an owner
           knows they are using Valora, but needs to see which shop they are
           in, next to the menu it applies to rather than up in the top bar. -->
      <div v-if="!isCollapsed" class="brand-text">
        <h2 class="logo" :title="displayShopName">{{ displayShopName }}</h2>
        <p class="brand-subtitle">{{ t('adminPanel') }}</p>
      </div>
    </div>

    <div v-if="!isCollapsed && showShopSwitcher" class="shop-switcher">
      <label class="shop-label" for="sidebar-shop">{{ t('shop') }}</label>
      <div class="shop-select-wrap">
        <select
          id="sidebar-shop"
          class="shop-select"
          :value="safeCurrentShop?.id ?? ''"
          @change="handleShopChange"
        >
          <option
            v-for="shop in safeShops"
            :key="String(shop.id)"
            :value="shop.id"
          >
            {{ shop.name }}
          </option>
        </select>
        <AppIcon name="chevron_down" :size="14" class="shop-caret" />
      </div>
    </div>

    <nav class="menu">
      <RouterLink
        v-if="showDashboard"
        to="/dashboard"
        class="menu-link dashboard-link"
        :title="isCollapsed ? t('menu.dashboard') : undefined"
        @click="emit('close-mobile')"
      >
        <ModuleIcon module="dashboard" :size="20" variant="plain" />
        <span v-if="!isCollapsed" class="menu-text">{{ t('menu.dashboard') }}</span>
      </RouterLink>

      <div
        v-for="group in visibleGroups"
        :key="group.key"
        class="menu-section"
      >
        <button
          v-if="!isCollapsed"
          class="group-toggle"
          type="button"
          :aria-expanded="openGroups[group.key] ? 'true' : 'false'"
          @click="emit('toggle-group', group.key)"
        >
          <span>{{ menuLabel(group.key, group.label) }}</span>
          <AppIcon name="chevron_down" :size="12" class="chevron" :class="{ open: openGroups[group.key] }" />
        </button>
        <div v-else class="group-divider" aria-hidden="true"></div>

        <div v-show="openGroups[group.key] || isCollapsed" class="group-items">
          <RouterLink
            v-for="item in group.items"
            :key="item.key"
            :to="item.route || '/dashboard'"
            class="menu-link"
            :title="isCollapsed ? itemLabel(item.key, item.label) : undefined"
            @click="emit('close-mobile')"
          >
            <ModuleIcon :module="item.key" :size="20" variant="plain" />
            <span v-if="!isCollapsed" class="menu-text">{{ itemLabel(item.key, item.label) }}</span>
            <span
              v-if="menuBadge(item.key) > 0"
              class="menu-badge"
              :class="item.key === 'orders' ? 'warning' : 'success'"
            >
              {{ menuBadge(item.key) }}
            </span>
          </RouterLink>
        </div>
      </div>
    </nav>

    <button
      type="button"
      class="collapse-toggle"
      :aria-label="isCollapsed ? t('menu.expandSidebar') : t('menu.collapseSidebar')"
      :title="isCollapsed ? t('menu.expandSidebar') : t('menu.collapseSidebar')"
      @click="emit('toggle-collapse')"
    >
      <AppIcon name="chevron_left" :size="16" :class="{ flipped: isCollapsed }" class="collapse-icon" />
      <span v-if="!isCollapsed">{{ t('menu.collapseSidebar') }}</span>
    </button>
  </aside>

  <div v-if="isMobileOpen" class="sidebar-overlay" @click="emit('close-mobile')" />
</template>

<style scoped>
.sidebar {
  position: sticky;
  top: 0;
  z-index: 30;
  width: 260px;
  min-width: 260px;
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 16px 12px 12px;
  overflow-y: auto;
  background: var(--surface);
  color: var(--text-primary);
  border-right: 1px solid var(--stroke-soft);
  transition: width 0.25s ease, min-width 0.25s ease, transform 0.25s ease;
  scrollbar-width: thin;
  scrollbar-color: var(--stroke) transparent;
}

.sidebar.collapsed {
  width: 72px;
  min-width: 72px;
}

/* ---------- brand */
.brand-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 8px 16px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--stroke-soft);
}

.sidebar.collapsed .brand-box {
  justify-content: center;
  padding: 4px 0 16px;
}

.brand-icon {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 10px;
  background: var(--brand-600);
  color: var(--text-on-brand);
  box-shadow: var(--brand-shadow);
}

/* Without this the name cannot shrink inside the flex row, so a long one
   pushes the box wider instead of being cut short. */
.brand-text {
  min-width: 0;
}

.logo {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text-primary);
  /* Shop names are written by their owners and can be long; the full name is
     on the element's title attribute. */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand-subtitle {
  margin: 1px 0 0;
  font-size: 12px;
  color: var(--text-tertiary);
}

/* ---------- shop */
.shop-switcher {
  margin: 4px 4px 12px;
}

.shop-label {
  display: block;
  margin-bottom: 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-tertiary);
}

.shop-select-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.shop-select {
  width: 100%;
  height: 38px;
  padding: 0 32px 0 12px;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-primary);
  font: inherit;
  font-size: 14px;
  outline: none;
  appearance: none;
  -webkit-appearance: none;
}

.shop-select:focus-visible {
  border-color: var(--brand-600);
  box-shadow: var(--focus-ring);
}

.shop-caret {
  position: absolute;
  right: 11px;
  pointer-events: none;
  color: var(--text-tertiary);
}

/* ---------- menu */
.menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
}

.menu-section {
  display: flex;
  flex-direction: column;
}

.group-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding: 6px 10px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-tertiary);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

.group-toggle:hover {
  color: var(--text-secondary);
}

.chevron {
  transition: transform 0.2s ease;
  transform: rotate(-90deg);
}

.chevron.open {
  transform: rotate(0deg);
}

.group-divider {
  height: 1px;
  margin: 10px 12px;
  background: var(--stroke-soft);
}

.group-items {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: background 0.15s ease, color 0.15s ease;
}

.sidebar.collapsed .menu-link {
  justify-content: center;
  padding: 0;
}

.menu-link:hover {
  background: var(--surface-muted);
  color: var(--text-primary);
}

.menu-link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.menu-link.router-link-active {
  background: var(--brand-50);
  color: var(--brand-700);
  font-weight: 600;
}

.menu-link.router-link-active :deep(.module-icon) {
  color: var(--brand-600);
}

.menu-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-badge {
  margin-left: auto;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.sidebar.collapsed .menu-badge {
  position: absolute;
  top: 2px;
  right: 8px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 10px;
}

.menu-badge.success {
  background: var(--success-50);
  color: var(--success-700);
}

.menu-badge.warning {
  background: var(--warning-50);
  color: var(--warning-700);
}

/* ---------- collapse */
.collapse-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 38px;
  margin-top: 12px;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-secondary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.collapse-toggle:hover {
  background: var(--surface-muted);
  color: var(--text-primary);
}

.collapse-icon {
  transition: transform 0.2s ease;
}

.collapse-icon.flipped {
  transform: rotate(180deg);
}

.sidebar-overlay {
  position: fixed;
  inset: 0;
  z-index: 20;
  background: var(--overlay);
}

@media (max-width: 1024px) {
  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    transform: translateX(-100%);
    box-shadow: var(--shadow-md);
  }

  .sidebar.mobileOpen {
    transform: translateX(0);
  }

  .collapse-toggle {
    display: none;
  }
}
</style>

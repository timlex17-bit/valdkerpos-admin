<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { clearModuleContract } from '@/services/moduleContract'
import AppIcon from '@/components/icons/AppIcon.vue'

type AppLocale = 'en' | 'id' | 'tet'

interface Props {
  isDark?: boolean
  userName?: string
  profileOpen?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isDark: false,
  userName: 'Owner',
  profileOpen: false,
})

const emit = defineEmits<{
  (e: 'toggle-mobile-sidebar'): void
  (e: 'toggle-dark'): void
  (e: 'toggle-profile'): void
}>()

const router = useRouter()
const { locale, t } = useI18n()

const userInitial = computed(() => {
  return (props.userName || 'U').trim().charAt(0).toUpperCase()
})

const currentLanguage = computed<AppLocale>({
  get: () => (locale.value as AppLocale) || 'en',
  set: (value) => {
    locale.value = value
    localStorage.setItem('lang', value)
  },
})

const openSettings = () => {
  emit('toggle-profile')
  router.push('/settings')
}

const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('auth_token')
  localStorage.removeItem('user')
  localStorage.removeItem('shop')
  localStorage.removeItem('shop_code')
  // Entitlements are per user. Leaving these behind let the next person to
  // log in on this browser inherit the previous user's modules until their
  // own contract arrived.
  localStorage.removeItem('effective_modules')
  clearModuleContract()

  router.replace('/login')
}
</script>

<template>
  <header class="topbar">
    <div class="topbar-left">
      <!-- The shop's name moved to the top of the sidebar, above "Admin
           panel", where it sits beside the menu it applies to. -->
      <button
        class="icon-btn mobile-menu-btn"
        type="button"
        :aria-label="t('menu.navigation')"
        @click="emit('toggle-mobile-sidebar')"
      >
        <AppIcon name="menu" :size="20" />
      </button>
    </div>

    <div class="topbar-right">
      <label class="language-switcher">
        <AppIcon name="globe" :size="18" class="language-icon" />
        <select v-model="currentLanguage" class="language-select" :aria-label="t('loginPage.language')">
          <option value="en">English</option>
          <option value="id">Indonesia</option>
          <option value="tet">Tetun</option>
        </select>
        <AppIcon name="chevron_down" :size="14" class="language-caret" />
      </label>

      <button
        class="icon-btn"
        type="button"
        :aria-label="props.isDark ? t('loginPage.lightMode') : t('loginPage.darkMode')"
        :title="props.isDark ? t('loginPage.lightMode') : t('loginPage.darkMode')"
        @click="emit('toggle-dark')"
      >
        <AppIcon :name="props.isDark ? 'sun' : 'moon'" :size="18" />
      </button>

      <div class="profile-wrap">
        <button
          class="profile-btn"
          type="button"
          :aria-expanded="props.profileOpen ? 'true' : 'false'"
          @click="emit('toggle-profile')"
        >
          <span class="avatar">{{ userInitial }}</span>
          <span class="profile-name">{{ props.userName }}</span>
          <AppIcon name="chevron_down" :size="14" class="profile-caret" :class="{ open: props.profileOpen }" />
        </button>

        <div v-if="props.profileOpen" class="profile-dropdown">
          <!--
            A "Profile" item belongs here, but there is no profile page and no
            /profile route yet, so the button did nothing when clicked - which
            reads to the user as a broken app rather than a missing feature.
            Restore this line once a profile page exists:
            <button class="dropdown-item" type="button" @click="openProfile">{{ t('profile') }}</button>
          -->
          <button class="dropdown-item" type="button" @click="openSettings">
            <AppIcon name="settings" :size="16" />
            {{ t('settings') }}
          </button>
          <button class="dropdown-item danger" type="button" @click="logout">
            <AppIcon name="logout" :size="16" />
            {{ t('logout') }}
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 64px;
  padding: 0 24px;
  background: color-mix(in srgb, var(--surface) 86%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--stroke-soft);
}

.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-btn {
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-secondary);
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.icon-btn:hover {
  background: var(--surface-muted);
  color: var(--text-primary);
}

.icon-btn:focus-visible,
.profile-btn:focus-visible,
.language-select:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.mobile-menu-btn {
  display: none;
}

.language-switcher {
  position: relative;
  display: flex;
  align-items: center;
}

.language-icon,
.language-caret {
  position: absolute;
  pointer-events: none;
  color: var(--text-tertiary);
}

.language-icon {
  left: 11px;
}

.language-caret {
  right: 11px;
}

.language-select {
  height: 38px;
  min-width: 132px;
  padding: 0 32px 0 36px;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-body);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}

.language-select:hover {
  background: var(--surface-muted);
}

.profile-wrap {
  position: relative;
}

.profile-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 10px 0 4px;
  border: 1px solid var(--stroke);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-primary);
  font: inherit;
  cursor: pointer;
}

.profile-btn:hover {
  background: var(--surface-muted);
}

.avatar {
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: 13px;
  font-weight: 700;
}

.profile-name {
  font-size: 14px;
  font-weight: 600;
}

.profile-caret {
  color: var(--text-tertiary);
  transition: transform 0.2s ease;
}

.profile-caret.open {
  transform: rotate(180deg);
}

.profile-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 40;
  width: 200px;
  padding: 6px;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-md);
  background: var(--surface);
  box-shadow: var(--shadow-md);
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-body);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}

.dropdown-item:hover {
  background: var(--surface-muted);
  color: var(--text-primary);
}

.dropdown-item.danger {
  color: var(--danger-600);
}

.dropdown-item.danger:hover {
  background: var(--danger-50);
  color: var(--danger-600);
}

@media (max-width: 1024px) {
  .topbar {
    padding: 0 16px;
  }

  .mobile-menu-btn {
    display: inline-flex;
  }

  .profile-name {
    display: none;
  }

  .language-select {
    min-width: 0;
    width: 96px;
  }
}
</style>

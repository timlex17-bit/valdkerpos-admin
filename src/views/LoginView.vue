<script setup lang="ts">
import { ref, computed, onMounted, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { applyTheme, THEME_STORAGE_KEY } from '@/utils/theme'
import api from '@/services/api'
import { ENDPOINTS } from '@/services/endpoints'
import { getApiErrorMessage } from '@/utils/apiError'
import CheckboxField from '@/components/form/CheckboxField.vue'

type AppLocale = 'en' | 'id' | 'tet'

type LoginUser = {
  id: number | string
  username: string
  full_name?: string
  email?: string
  role?: string
  businessType?: string
  plan?: string
  effectiveModules?: string[]
  menuPermissions?: unknown
  role_label?: string
  shop_id?: number | string
  shop_name?: string
  shop_business_type?: string
  shop_plan?: string
  shop_code?: string
  is_staff?: boolean
  is_superuser?: boolean
  is_platform_admin?: boolean
  is_shop_user?: boolean
  is_shop_owner?: boolean
  is_shop_admin?: boolean
  is_shop_manager?: boolean
  is_shop_cashier?: boolean
  menu_permissions?: unknown
  effective_modules?: string[]
}

type LoginShop = {
  id: number | string
  name: string
  code?: string
  slug?: string
  businessType?: string
  business_type?: string
  business_type_value?: string
  plan?: string
  address?: string
  phone?: string
  email?: string
  logo?: string
  logo_url?: string
  all_category_icon?: string | null
  all_category_icon_url?: string
  features?: Record<string, any>
}

type LoginResponse = {
  token: string
  user: LoginUser
  shop?: LoginShop
  effective_modules?: string[]
}

const router = useRouter()
const { t, locale } = useI18n()

const shopCode = ref('')
const username = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)
const showForgotHint = ref(false)
const isDark = ref(localStorage.getItem(THEME_STORAGE_KEY) === 'true')
watchEffect(() => applyTheme(isDark.value))
const isLoading = ref(false)
const errorMessage = ref('')

const API_LOGIN_URL = ENDPOINTS.AUTH_LOGIN

// The login page has no topbar, so it carries its own language picker; the
// choice is stored where the topbar reads it, so it stays after login.
const currentLanguage = computed<AppLocale>({
  get: () => (locale.value as AppLocale) || 'en',
  set: (value) => {
    locale.value = value
    localStorage.setItem('lang', value)
  },
})

const canSubmit = computed(() => {
  return (
    shopCode.value.trim() !== '' &&
    username.value.trim() !== '' &&
    password.value.trim() !== ''
  )
})

const toggleDark = () => {
  isDark.value = !isDark.value
  localStorage.setItem('valdker_theme_dark', String(isDark.value))
}

const togglePassword = () => {
  showPassword.value = !showPassword.value
}

const saveAuthToStorage = (data: LoginResponse) => {
  const shopBusinessType =
    data.user.businessType ||
    data.user.shop_business_type ||
    data.shop?.businessType ||
    data.shop?.business_type ||
    ''
  const shopPlan = data.user.plan || data.user.shop_plan || data.shop?.plan || 'BASIC'
  const effectiveModules = Array.isArray(data.effective_modules)
    ? data.effective_modules
    : Array.isArray(data.user.effectiveModules)
      ? data.user.effectiveModules
      : Array.isArray(data.user.effective_modules)
        ? data.user.effective_modules
        : []
  const userWithShopProfile: LoginUser = {
    ...data.user,
    role: data.user.role || 'cashier',
    businessType: shopBusinessType,
    plan: shopPlan,
    effectiveModules,
    menuPermissions: data.user.menuPermissions || data.user.menu_permissions || [],
    shop_id: data.user.shop_id || data.shop?.id,
    shop_name: data.user.shop_name || data.shop?.name,
    shop_business_type: shopBusinessType,
    shop_plan: shopPlan,
    menu_permissions: data.user.menu_permissions || data.user.menuPermissions || [],
    effective_modules: effectiveModules,
  }

  localStorage.setItem('token', data.token)
  localStorage.setItem('user', JSON.stringify(userWithShopProfile))
  localStorage.setItem('effective_modules', JSON.stringify(effectiveModules))

  if (data.shop) {
    localStorage.setItem(
      'shop',
      JSON.stringify({
        ...data.shop,
        businessType: data.shop.businessType || data.shop.business_type || shopBusinessType,
        business_type: data.shop.business_type || shopBusinessType,
        plan: data.shop.plan || shopPlan,
      })
    )
  }

  localStorage.setItem(
    'shop_code',
    userWithShopProfile.shop_code || data.shop?.code || shopCode.value.trim().toUpperCase()
  )

  if (rememberMe.value) {
    localStorage.setItem('remember_shop_code', shopCode.value)
    localStorage.setItem('remember_username', username.value)
    localStorage.setItem('remember_me', 'true')
  } else {
    localStorage.removeItem('remember_shop_code')
    localStorage.removeItem('remember_username')
    localStorage.removeItem('remember_me')
  }
}

const handleLogin = async () => {
  errorMessage.value = ''

  if (!canSubmit.value) {
    errorMessage.value = t('loginPage.fillAllFields')
    return
  }

  try {
    isLoading.value = true

    const payload = {
      shop_code: shopCode.value.trim(),
      username: username.value.trim(),
      password: password.value,
    }

    const { data } = await api.post<LoginResponse>(API_LOGIN_URL, payload)

    if (!data?.token) {
      throw new Error('missing token')
    }

    saveAuthToStorage(data)

    // The router guard forwards a user who may not see the dashboard to the
    // first page they may open.
    router.replace('/dashboard')
  } catch (error: unknown) {
    errorMessage.value = getApiErrorMessage(error, t('loginPage.failed'))
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  const token = localStorage.getItem('token')
  if (token) {
    router.replace('/dashboard')
    return
  }

  const savedTheme = localStorage.getItem('valdker_theme_dark')
  isDark.value = savedTheme === 'true'

  const savedRemember = localStorage.getItem('remember_me') === 'true'
  rememberMe.value = savedRemember

  if (savedRemember) {
    shopCode.value = localStorage.getItem('remember_shop_code') || ''
    username.value = localStorage.getItem('remember_username') || ''
  }
})
</script>

<template>
  <div class="login-page">
    <div class="login-shell">
      <div class="login-brand-panel">
        <div class="brand-top">
          <div class="brand-badge">ValoraPOS</div>

          <div class="brand-controls">
            <select v-model="currentLanguage" class="language-select" :aria-label="t('loginPage.language')">
              <option value="en">English</option>
              <option value="id">Indonesia</option>
              <option value="tet">Tetun</option>
            </select>
            <button class="theme-toggle" type="button" @click="toggleDark">
              {{ isDark ? t('loginPage.lightMode') : t('loginPage.darkMode') }}
            </button>
          </div>
        </div>

        <div class="brand-content">
          <p class="eyebrow">{{ t('loginPage.eyebrow') }}</p>
          <h1>{{ t('loginPage.headline') }}</h1>
          <p class="brand-description">
            {{ t('loginPage.description') }}
          </p>

          <div class="brand-cards">
            <div class="mini-card">
              <span class="mini-card-label">{{ t('loginPage.retail') }}</span>
              <strong>{{ t('loginPage.retailText') }}</strong>
            </div>

            <div class="mini-card">
              <span class="mini-card-label">{{ t('loginPage.restaurant') }}</span>
              <strong>{{ t('loginPage.restaurantText') }}</strong>
            </div>

            <div class="mini-card">
              <span class="mini-card-label">{{ t('loginPage.workshop') }}</span>
              <strong>{{ t('loginPage.workshopText') }}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="login-form-panel">
        <div class="login-card">
          <div class="login-card-header">
            <div class="logo-circle" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26">
                <path d="M4.2,5.2 L12,19.4 L19.8,5.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
            <div>
              <h2>{{ t('loginPage.title') }}</h2>
              <p>{{ t('loginPage.subtitle') }}</p>
            </div>
          </div>

          <form class="login-form" @submit.prevent="handleLogin">
            <div class="form-group">
              <label for="shopCode">{{ t('loginPage.shopCode') }}</label>
              <input
                id="shopCode"
                v-model="shopCode"
                type="text"
                :placeholder="t('loginPage.shopCodePlaceholder')"
                autocomplete="organization"
              />
            </div>

            <div class="form-group">
              <label for="username">{{ t('loginPage.username') }}</label>
              <input
                id="username"
                v-model="username"
                type="text"
                :placeholder="t('loginPage.usernamePlaceholder')"
                autocomplete="username"
              />
            </div>

            <div class="form-group">
              <label for="password">{{ t('loginPage.password') }}</label>

              <div class="password-wrap">
                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  :placeholder="t('loginPage.passwordPlaceholder')"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="password-toggle"
                  @click="togglePassword"
                >
                  {{ showPassword ? t('loginPage.hidePassword') : t('loginPage.showPassword') }}
                </button>
              </div>
            </div>

            <div class="form-options">
              <CheckboxField v-model="rememberMe" :label="t('loginPage.rememberMe')" class="remember-box" />

              <button type="button" class="forgot-link" @click="showForgotHint = !showForgotHint">
                {{ t('loginPage.forgotPassword') }}
              </button>
            </div>

            <p v-if="showForgotHint" class="forgot-hint">{{ t('loginPage.forgotPasswordHint') }}</p>

            <p v-if="errorMessage" class="error-message" role="alert">
              {{ errorMessage }}
            </p>

            <button
              type="submit"
              class="login-button"
              :disabled="isLoading || !canSubmit"
            >
              <span v-if="!isLoading">{{ t('loginPage.submit') }}</span>
              <span v-else>{{ t('loginPage.submitting') }}</span>
            </button>
          </form>

          <div class="login-footer">
            <p>{{ t('loginPage.footer') }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Colours come from the tokens in style.css, which switch with
   <html data-theme>, so there are no per-theme rules here. */
.login-page {
  min-height: 100vh;
  background: var(--app-bg);
  color: var(--text-primary);
}

.login-shell {
  min-height: 100vh;
  max-width: 1280px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(380px, 440px);
  align-items: center;
  gap: 64px;
  padding: 32px 40px;
}

.login-brand-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: calc(100vh - 64px);
}

.brand-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 64px;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 14px;
  border: 1px solid var(--stroke);
  border-radius: 999px;
  background: var(--surface);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.brand-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.language-select,
.theme-toggle {
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-body);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.language-select:hover,
.theme-toggle:hover {
  background: var(--surface-muted);
}

.language-select:focus-visible,
.theme-toggle:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.brand-content {
  max-width: 600px;
}

.eyebrow {
  margin: 0 0 16px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--brand-600);
}

.brand-content h1 {
  margin: 0;
  font-size: 52px;
  line-height: 1.05;
  font-weight: 700;
  letter-spacing: -0.035em;
}

.brand-description {
  max-width: 500px;
  margin-top: 20px;
  font-size: 17px;
  line-height: 1.7;
  color: var(--text-secondary);
}

.brand-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  max-width: 600px;
  margin-top: 40px;
}

.mini-card {
  min-height: 104px;
  padding: 16px;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-md);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
}

.mini-card-label {
  display: inline-block;
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-600);
}

.mini-card strong {
  display: block;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
  color: var(--text-body);
}

.login-form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-card {
  width: 100%;
  padding: 32px;
  border: 1px solid var(--stroke);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-md);
}

.login-card-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
}

.logo-circle {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 14px;
  background: var(--brand-600);
  color: var(--text-on-brand);
  box-shadow: var(--brand-shadow);
}

.login-card-header h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.login-card-header p {
  margin: 4px 0 0;
  font-size: 14px;
  color: var(--text-secondary);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-body);
}

.form-group input {
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--stroke-strong);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-primary);
  font: inherit;
  font-size: 15px;
  outline: none;
  box-shadow: var(--shadow-xs);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.form-group input::placeholder {
  color: var(--text-tertiary);
}

.form-group input:focus {
  border-color: var(--brand-600);
  box-shadow: var(--focus-ring);
}

.password-wrap {
  position: relative;
}

.password-wrap input {
  padding-right: 84px;
}

.password-toggle {
  position: absolute;
  top: 50%;
  right: 8px;
  transform: translateY(-50%);
  padding: 6px 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--brand-600);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.password-toggle:hover {
  background: var(--brand-50);
}

.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.remember-box {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: var(--text-body);
}

.forgot-link {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--brand-600);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.forgot-link:hover {
  color: var(--brand-700);
}

.forgot-hint {
  margin: -4px 0 0;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: 13px;
  line-height: 1.5;
}

.error-message {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--danger-200);
  border-radius: var(--radius-sm);
  background: var(--danger-50);
  color: var(--danger-700);
  font-size: 14px;
}

.login-button {
  height: 46px;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--brand-600);
  color: var(--text-on-brand);
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: var(--shadow-xs);
  transition: background 0.15s ease, opacity 0.15s ease;
}

.login-button:hover:not(:disabled) {
  background: var(--brand-700);
}

.login-button:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.login-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.login-footer {
  margin-top: 20px;
  text-align: center;
}

.login-footer p {
  margin: 0;
  font-size: 13px;
  color: var(--text-tertiary);
}

@media (max-width: 1100px) {
  .login-shell {
    grid-template-columns: 1fr;
    gap: 32px;
    padding: 24px;
  }

  .login-brand-panel {
    min-height: auto;
  }

  .brand-top {
    margin-bottom: 32px;
  }

  .brand-content h1 {
    font-size: 40px;
  }

  .login-form-panel {
    justify-content: flex-start;
  }

  .login-card {
    max-width: 480px;
  }
}

@media (max-width: 768px) {
  .brand-content h1 {
    font-size: 32px;
  }

  .brand-description {
    font-size: 15px;
  }

  .brand-cards {
    grid-template-columns: 1fr;
  }

  .login-card {
    max-width: 100%;
    padding: 24px;
  }
}

@media (max-width: 640px) {
  .login-shell {
    padding: 16px;
  }

  .brand-top {
    flex-wrap: wrap;
  }

  .form-options {
    flex-direction: column;
    align-items: flex-start;
  }

  .brand-content h1 {
    font-size: 28px;
  }
}
</style>

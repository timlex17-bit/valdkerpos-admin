<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/services/api'
import { getApiErrorMessage } from '@/utils/apiError'
import { ENDPOINTS } from '@/services/endpoints'
import { loadModuleContract } from '@/services/moduleContract'
import { normalizeBusinessType, normalizePlan } from '@/utils/moduleVisibility'
import CheckboxField from '@/components/form/CheckboxField.vue'
import ToggleField from '@/components/form/ToggleField.vue'

const { t, locale } = useI18n()

const businessTypeOptions = computed(() => [
  { value: 'RETAIL', label: t('settingsPage.retail') },
  { value: 'WORKSHOP', label: t('settingsPage.workshop') },
  { value: 'RESTAURANT', label: t('settingsPage.restaurant') },
])

const planOptions = [
  { value: 'BASIC', label: 'Basic' },
  { value: 'PRO', label: 'Pro' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
]

const form = reactive({
  name: '',
  businessType: 'RETAIL',
  plan: 'BASIC',
})

const original = reactive({
  businessType: 'RETAIL',
  plan: 'BASIC',
})

const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

/* ------------------------------------------------------------------ *
 * POS settings (backend model POSSettings, nested under /api/shop/me/)
 * ------------------------------------------------------------------ */

type PosSettingsApi = {
  tax_percent?: string | number
  invoice_prefix?: string
  low_stock_threshold?: number
  allow_negative_stock?: boolean
}

const posForm = reactive({
  taxPercent: '0.00',
  invoicePrefix: '',
  lowStockThreshold: 5,
  allowNegativeStock: false,
})

const posOriginal = reactive({
  taxPercent: '0.00',
  invoicePrefix: '',
  lowStockThreshold: 5,
  allowNegativeStock: false,
})

const posLoaded = ref(false)
const posSaving = ref(false)
const posError = ref('')
const posSuccess = ref('')

const confirmOpen = ref(false)
const negativeStockAcknowledged = ref(false)

/**
 * The backend refuses this PATCH for anyone but owner/admin
 * (MyShopAPIView.patch), so the form is read-only for everyone else rather
 * than offering a save that is guaranteed to 403.
 */
const canEditSettings = computed(() => {
  const user = parseStorage<Record<string, any> | null>('user', null)
  const role = String(user?.role || '').toLowerCase().trim()
  return role === 'owner' || role === 'admin' || Boolean(user?.is_shop_owner || user?.is_shop_admin)
})

const invoicePrefixChanged = computed(
  () => posForm.invoicePrefix.trim() !== posOriginal.invoicePrefix.trim(),
)

const enablingNegativeStock = computed(
  () => posForm.allowNegativeStock && !posOriginal.allowNegativeStock,
)

const posDirty = computed(
  () =>
    invoicePrefixChanged.value ||
    posForm.allowNegativeStock !== posOriginal.allowNegativeStock ||
    String(posForm.taxPercent).trim() !== String(posOriginal.taxPercent).trim() ||
    Number(posForm.lowStockThreshold) !== Number(posOriginal.lowStockThreshold),
)

/** Changes serious enough to stop and confirm before sending. */
const riskyChanges = computed(() => {
  const items: string[] = []
  if (invoicePrefixChanged.value) items.push('invoice_prefix')
  if (enablingNegativeStock.value) items.push('allow_negative_stock')
  return items
})

const confirmBlocked = computed(
  () => enablingNegativeStock.value && !negativeStockAcknowledged.value,
)

/* ------------------------------------------------------------------ *
 * Device sessions
 * ------------------------------------------------------------------ */

type DeviceSession = {
  id: number
  device_label: string
  created_at: string
  last_used_at: string
  is_current: boolean
}

const sessions = ref<DeviceSession[]>([])
const sessionsLoading = ref(false)
const sessionsError = ref('')
const revokingId = ref<number | null>(null)

const businessTypeLabel = computed(
  () => businessTypeOptions.value.find((o) => o.value === form.businessType)?.label || form.businessType,
)
const planLabel = computed(
  () => planOptions.find((o) => o.value === form.plan)?.label || form.plan,
)

// Neither field is editable here any more, so this never fires. Kept so the
// banner still works if a future screen lets a platform admin change them.
const showModuleWarning = computed(
  () => form.businessType !== original.businessType || form.plan !== original.plan,
)

function parseStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function loadStoredShop() {
  const user = parseStorage<Record<string, any> | null>('user', null)
  const shop = parseStorage<Record<string, any> | null>('shop', null)
  const businessType = normalizeBusinessType(
    shop?.businessType || shop?.business_type || user?.businessType || user?.shop_business_type,
  )
  const plan = normalizePlan(shop?.plan || user?.plan || user?.shop_plan)

  form.name = String(shop?.name || user?.shop_name || '')
  form.businessType = businessType
  form.plan = plan
  original.businessType = businessType
  original.plan = plan
}

/**
 * Caches the shop profile this page just read from the server.
 *
 * It deliberately does NOT touch `effective_modules`. It used to recompute
 * that list from the form's own values and write it to localStorage, which
 * made the browser the authority on its own entitlements - merely opening
 * this page overwrote what the backend granted at login. Entitlements come
 * from the login response and `GET /api/modules/`, and from nowhere else.
 */
function persistProfile() {
  const user = parseStorage<Record<string, any> | null>('user', null)
  const shop = parseStorage<Record<string, any> | null>('shop', null)

  if (user) {
    localStorage.setItem(
      'user',
      JSON.stringify({
        ...user,
        businessType: form.businessType,
        plan: form.plan,
        shop_business_type: form.businessType,
        shop_plan: form.plan,
      }),
    )
  }

  localStorage.setItem(
    'shop',
    JSON.stringify({
      ...(shop || {}),
      name: form.name || shop?.name || user?.shop_name || 'Shop',
      businessType: form.businessType,
      business_type: form.businessType,
      plan: form.plan,
    }),
  )
}

async function fetchShop() {
  loading.value = true
  errorMessage.value = ''

  try {
    const { data } = await api.get(ENDPOINTS.SHOP_ME)
    form.name = data?.name || form.name
    form.businessType = normalizeBusinessType(data?.businessType || data?.business_type || form.businessType)
    form.plan = normalizePlan(data?.plan || form.plan)
    original.businessType = form.businessType
    original.plan = form.plan
    applyPosSettings(data?.pos_settings)
    persistProfile()
    // The plan shown here and the modules the menu shows must agree, so pull
    // a fresh contract whenever the profile is (re)read.
    void loadModuleContract()
  } catch (error: any) {
    // Falling back to the cached profile is fine, but saying nothing is not:
    // the user would read stale values as current ones.
    loadStoredShop()
    errorMessage.value = getApiErrorMessage(error, t('settingsPage.loadFailedShowingCached'))
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  // business_type and plan are managed by the platform administrator; the API
  // rejects them with 403, so they are not part of what this page submits.
  const payload = {
    name: form.name.trim(),
  }

  try {
    await api.patch(ENDPOINTS.SHOP_ME, payload)
    persistProfile()
    successMessage.value = t('settingsPage.shopSaved')
  } catch (error: any) {
    // A rejected save must not look like a successful one. The previous branch
    // reported "saved locally", advanced `original`, and ran persistProfile(),
    // which wrote the unsaved plan and its recomputed effective_modules into
    // localStorage - so a refused upgrade still unlocked the menus client-side.
    form.plan = original.plan
    form.businessType = original.businessType
    errorMessage.value = getApiErrorMessage(error, t('settingsPage.shopSaveFailed'))
  } finally {
    saving.value = false
  }
}

function applyPosSettings(data?: PosSettingsApi | null) {
  if (!data) {
    posLoaded.value = false
    return
  }

  posForm.taxPercent = String(data.tax_percent ?? '0.00')
  posForm.invoicePrefix = String(data.invoice_prefix ?? '')
  posForm.lowStockThreshold = Number(data.low_stock_threshold ?? 5)
  posForm.allowNegativeStock = Boolean(data.allow_negative_stock)

  Object.assign(posOriginal, posForm)
  posLoaded.value = true
}

/** Save button: stop for a confirmation when a change carries consequences. */
function requestPosSave() {
  posError.value = ''
  posSuccess.value = ''

  if (riskyChanges.value.length) {
    negativeStockAcknowledged.value = false
    confirmOpen.value = true
    return
  }

  void savePosSettings()
}

async function savePosSettings() {
  confirmOpen.value = false
  posSaving.value = true
  posError.value = ''
  posSuccess.value = ''

  const payload = {
    pos_settings: {
      tax_percent: String(posForm.taxPercent).trim() || '0',
      invoice_prefix: posForm.invoicePrefix.trim(),
      low_stock_threshold: Number(posForm.lowStockThreshold) || 0,
      allow_negative_stock: posForm.allowNegativeStock,
    },
  }

  try {
    const { data } = await api.patch(ENDPOINTS.SHOP_ME, payload)
    // Re-read from the response rather than assuming the payload was accepted
    // as sent - the server normalises the prefix and may clamp values.
    applyPosSettings(data?.pos_settings ?? payload.pos_settings)
    posSuccess.value = t('settingsPage.posSaved')
  } catch (error: any) {
    // Nothing local advances on failure: posForm keeps the rejected input so
    // the user can correct it, and posOriginal still holds what the server has.
    posError.value = getApiErrorMessage(error, t('settingsPage.posSaveFailed'), { allFields: true })
  } finally {
    posSaving.value = false
  }
}

function cancelPosConfirm() {
  confirmOpen.value = false
  negativeStockAcknowledged.value = false
}

function formatDateTime(value: string) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(locale.value === 'id' ? 'id-ID' : locale.value === 'tet' ? 'pt-PT' : 'en-US')
}

async function fetchSessions() {
  sessionsLoading.value = true
  sessionsError.value = ''

  try {
    const { data } = await api.get<DeviceSession[]>(ENDPOINTS.AUTH_SESSIONS)
    sessions.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    sessions.value = []
    sessionsError.value = getApiErrorMessage(error, t('settingsPage.sessionsLoadFailed'), { allFields: true })
  } finally {
    sessionsLoading.value = false
  }
}

async function revokeSession(session: DeviceSession) {
  // Revoking your own session is just logging out, and the topbar already
  // does that properly (it clears the cached contract too), so this never
  // offers it.
  if (session.is_current) return

  revokingId.value = session.id
  sessionsError.value = ''

  try {
    await api.post(ENDPOINTS.authSessionRevoke(session.id))
    // Re-read rather than splicing the row out locally, so the list shown is
    // the list the server actually has.
    await fetchSessions()
  } catch (error: any) {
    sessionsError.value = getApiErrorMessage(error, t('settingsPage.revokeFailed'), { allFields: true })
  } finally {
    revokingId.value = null
  }
}

onMounted(() => {
  loadStoredShop()
  fetchShop()
  fetchSessions()
})
</script>

<template>
  <div class="settings-page">
    <section class="page-header">
      <div>
        <h1 class="page-title">{{ t('settingsPage.title') }}</h1>
        <p class="page-subtitle">{{ t('settingsPage.subtitle') }}</p>
      </div>
      <button class="btn btn-primary" type="button" :disabled="saving || loading" @click="saveSettings">
        {{ saving ? t('settingsPage.saving') : t('settingsPage.saveChanges') }}
      </button>
    </section>

    <section v-if="showModuleWarning" class="alert-card warning">
      {{ t('settingsPage.moduleWarning') }}
    </section>

    <section v-if="successMessage" class="alert-card success">
      {{ successMessage }}
    </section>

    <section v-if="errorMessage" class="alert-card muted">
      {{ errorMessage }}
    </section>

    <section class="settings-card">
      <div class="form-grid">
        <label class="form-group">
          <span>{{ t('settingsPage.shopName') }}</span>
          <input v-model="form.name" class="form-input" type="text" :placeholder="t('settingsPage.shopName')" />
        </label>

        <div class="form-group">
          <span>{{ t('settingsPage.businessType') }}</span>
          <p class="form-readonly">{{ businessTypeLabel }}</p>
        </div>

        <div class="form-group">
          <span>{{ t('settingsPage.plan') }}</span>
          <p class="form-readonly">{{ planLabel }}</p>
          <small class="form-hint">
            {{ t('settingsPage.planHint') }}
          </small>
        </div>
      </div>
    </section>

    <!-- POS settings -->
    <section class="settings-card">
      <div class="card-head">
        <div>
          <h2>{{ t('settingsPage.posTitle') }}</h2>
          <p>{{ t('settingsPage.posSubtitle') }}</p>
        </div>
        <button
          v-if="canEditSettings"
          class="btn btn-primary"
          type="button"
          :disabled="posSaving || loading || !posLoaded || !posDirty"
          @click="requestPosSave"
        >
          {{ posSaving ? t('settingsPage.saving') : t('settingsPage.savePos') }}
        </button>
      </div>

      <p v-if="!canEditSettings" class="alert-card muted inline-alert">
        {{ t('settingsPage.readOnlyNotice') }}
      </p>

      <p v-if="posError" class="alert-card error inline-alert">{{ posError }}</p>
      <p v-if="posSuccess" class="alert-card success inline-alert">{{ posSuccess }}</p>

      <div v-if="!posLoaded && !loading" class="alert-card muted inline-alert">
        {{ t('settingsPage.noPosSettings') }}
      </div>

      <div v-else class="form-grid">
        <label class="form-group">
          <span>{{ t('settingsPage.taxPercent') }}</span>
          <input
            v-model="posForm.taxPercent"
            class="form-input"
            type="number"
            step="0.01"
            min="0"
            :disabled="!canEditSettings || posSaving"
          />
          <small class="form-hint">{{ t('settingsPage.taxHint') }}</small>
        </label>

        <label class="form-group">
          <span>{{ t('settingsPage.invoicePrefix') }}</span>
          <input
            v-model="posForm.invoicePrefix"
            class="form-input"
            type="text"
            maxlength="16"
            placeholder="VALDKER-"
            :disabled="!canEditSettings || posSaving"
          />
          <small v-if="invoicePrefixChanged" class="form-hint danger">
            {{ t('settingsPage.invoicePrefixChangedHint') }}
          </small>
          <small v-else class="form-hint">
            {{ t('settingsPage.invoicePrefixHint') }}
          </small>
        </label>

        <label class="form-group">
          <span>{{ t('settingsPage.lowStockThreshold') }}</span>
          <input
            v-model="posForm.lowStockThreshold"
            class="form-input"
            type="number"
            min="0"
            :disabled="!canEditSettings || posSaving"
          />
          <small class="form-hint">{{ t('settingsPage.lowStockHint') }}</small>
        </label>

        <div class="form-group toggle-group">
          <ToggleField
            v-model="posForm.allowNegativeStock"
            :label="t('settingsPage.allowNegativeStock')"
            :description="posForm.allowNegativeStock ? t('settingsPage.allowed') : t('settingsPage.blocked')"
            :disabled="!canEditSettings || posSaving"
          />
          <small class="form-hint" :class="{ danger: enablingNegativeStock }">
            {{ t('settingsPage.negativeStockHint') }}
          </small>
        </div>
      </div>
    </section>

    <!-- Active device sessions -->
    <section class="settings-card">
      <div class="card-head">
        <div>
          <h2>{{ t('settingsPage.sessionsTitle') }}</h2>
          <p>{{ t('settingsPage.sessionsSubtitle') }}</p>
        </div>
        <button
          class="btn btn-ghost"
          type="button"
          :disabled="sessionsLoading"
          @click="fetchSessions"
        >
          {{ sessionsLoading ? t('common.loading') : t('common.refresh') }}
        </button>
      </div>

      <p v-if="sessionsError" class="alert-card error inline-alert">{{ sessionsError }}</p>

      <div v-if="sessionsLoading && !sessions.length" class="alert-card muted inline-alert">
        {{ t('settingsPage.loadingSessions') }}
      </div>

      <div v-else-if="!sessions.length" class="alert-card muted inline-alert">
        {{ t('settingsPage.noSessions') }}
      </div>

      <div v-else class="session-list">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="session-row"
          :class="{ current: session.is_current }"
        >
          <div class="session-copy">
            <div class="session-title">
              <span v-if="session.device_label">{{ session.device_label }}</span>
              <span v-else class="unlabelled">{{ t('settingsPage.unlabelledDevice') }}</span>
              <span v-if="session.is_current" class="session-badge">{{ t('settingsPage.thisDevice') }}</span>
            </div>
            <div class="session-meta">
              {{ t('settingsPage.sessionMeta', { lastUsed: formatDateTime(session.last_used_at), signedIn: formatDateTime(session.created_at) }) }}
            </div>
          </div>

          <!--
            No revoke button for the current session: revoking it is a logout,
            and Logout in the topbar already does that properly.
          -->
          <span v-if="session.is_current" class="session-note">{{ t('settingsPage.useLogout') }}</span>
          <button
            v-else
            class="btn btn-danger"
            type="button"
            :disabled="revokingId === session.id"
            @click="revokeSession(session)"
          >
            {{ revokingId === session.id ? t('settingsPage.revoking') : t('settingsPage.revoke') }}
          </button>
        </div>
      </div>
    </section>

    <!-- Confirmation for consequential POS changes -->
    <div v-if="confirmOpen" class="modal-overlay" @click.self="cancelPosConfirm">
      <div class="modal-card">
        <h2>{{ t('settingsPage.confirmTitle') }}</h2>

        <div v-if="invoicePrefixChanged" class="confirm-block">
          <h3>{{ t('settingsPage.invoicePrefix') }}</h3>
          <p>
            <code>{{ posOriginal.invoicePrefix || t('settingsPage.empty') }}</code>
            &rarr;
            <code>{{ posForm.invoicePrefix.trim() || t('settingsPage.empty') }}</code>
          </p>
          <p class="confirm-note">
            {{ t('settingsPage.confirmInvoicePrefix') }}
          </p>
        </div>

        <div v-if="enablingNegativeStock" class="confirm-block danger">
          <h3>{{ t('settingsPage.allowNegativeStock') }}</h3>
          <p class="confirm-note">
            {{ t('settingsPage.confirmNegativeStock') }}
          </p>
          <CheckboxField
            v-model="negativeStockAcknowledged"
            :label="t('settingsPage.confirmNegativeStockCheck')"
            class="confirm-check"
          />
        </div>

        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" @click="cancelPosConfirm">{{ t('common.cancel') }}</button>
          <button
            class="btn btn-primary"
            type="button"
            :disabled="confirmBlocked || posSaving"
            @click="savePosSettings"
          >
            {{ t('settingsPage.saveChanges') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-readonly {
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(127, 127, 127, 0.12);
  font-weight: 600;
}

.form-hint {
  margin-top: 6px;
  opacity: 0.75;
  line-height: 1.4;
}

.settings-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.page-header,
.settings-card,
.alert-card {
  background: var(--surface);
  border: 1px solid var(--stroke);
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.04);
}

.page-header {
  padding: 24px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.page-title {
  margin: 0;
  font-size: 30px;
  font-weight: 700;
  color: var(--text-primary);
}

.page-subtitle {
  margin: 8px 0 0;
  color: var(--text-secondary);
}

.settings-card {
  padding: 24px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-weight: 600;
  color: var(--text-body);
}

.form-input {
  min-height: 46px;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  padding: 0 14px;
  outline: none;
  color: var(--text-primary);
}

.form-input:focus {
  border-color: var(--brand-600);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand-600) 12%, transparent);
}

.alert-card {
  padding: 14px 16px;
  font-weight: 600;
}

.alert-card.warning {
  background: var(--warning-50);
  border-color: var(--warning-200);
  color: var(--warning-700);
}

.alert-card.success {
  background: var(--success-50);
  border-color: var(--success-200);
  color: var(--success-700);
}

.alert-card.muted {
  background: var(--surface-subtle);
  color: var(--text-secondary);
}

.alert-card.error {
  background: var(--surface-subtle);
  border-color: var(--danger-200);
  color: var(--danger-600);
}

.inline-alert {
  margin: 0 0 16px;
  border-radius: 12px;
  font-weight: 600;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.card-head h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
}

.card-head p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-weight: 500;
}

.form-hint.danger {
  color: var(--danger-600);
  font-weight: 600;
  opacity: 1;
}

.toggle-group .toggle-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 46px;
  font-weight: 600;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.session-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  flex-wrap: wrap;
}

.session-row.current {
  border-color: var(--success-200);
  background: var(--success-50);
}

.session-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: var(--text-primary);
}

.session-title .unlabelled {
  color: var(--text-tertiary);
  font-style: italic;
  font-weight: 600;
}

.session-badge {
  border-radius: 999px;
  background: var(--success-600);
  color: var(--text-on-brand);
  padding: 2px 9px;
  font-size: 0.68rem;
  font-weight: 700;
}

.session-meta {
  margin-top: 4px;
  color: var(--text-secondary);
  font-size: 0.82rem;
}

.session-note {
  color: var(--text-secondary);
  font-size: 0.82rem;
  font-weight: 600;
}

.btn-ghost {
  background: var(--surface);
  border: 1px solid var(--stroke);
  color: var(--text-body);
}

.btn-danger {
  background: var(--danger-600);
  color: var(--text-on-brand);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 60;
}

.modal-card {
  background: var(--surface);
  border-radius: 20px;
  padding: 24px;
  width: min(560px, 100%);
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
}

.modal-card h2 {
  margin: 0 0 16px;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
}

.confirm-block {
  border: 1px solid var(--stroke);
  border-radius: 14px;
  padding: 14px 16px;
  margin-bottom: 14px;
}

.confirm-block.danger {
  border-color: var(--danger-200);
  background: var(--surface-subtle);
}

.confirm-block h3 {
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.confirm-block p {
  margin: 0 0 8px;
  color: var(--text-body);
}

.confirm-block code {
  background: rgba(127, 127, 127, 0.14);
  border-radius: 6px;
  padding: 2px 6px;
  font-weight: 600;
}

.confirm-note {
  font-size: 0.88rem;
  line-height: 1.5;
}

.confirm-check {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-weight: 600;
  color: var(--danger-700);
  cursor: pointer;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}

.btn {
  min-height: 44px;
  padding: 0 16px;
  border: none;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--brand-gradient);
  color: var(--text-on-brand);
}

@media (max-width: 992px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>

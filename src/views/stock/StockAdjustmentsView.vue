<template>
  <div class="dashboard-page">
    <section class="page-header">
      <div>
        <h1 class="page-title">{{ t('stockAdjustmentsPage.title') }}</h1>
        <p class="page-subtitle">
          {{ t('stockAdjustmentsPage.subtitle') }}
        </p>

        <div class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span>/</span>
          <span>{{ t('common.pos') }}</span>
          <span>/</span>
          <span class="active">{{ t('stockAdjustmentsPage.title') }}</span>
        </div>
      </div>

      <div class="header-actions">
        <button class="refresh-btn" @click="fetchStockAdjustments" :disabled="loading">
          {{ loading ? t('common.loading') : t('productsPage.refresh') }}
        </button>

        <button class="add-btn" @click="openAddModal">
          <span>+</span>
          {{ t('stockAdjustmentsPage.addStockAdjustment') }}
        </button>
      </div>
    </section>

    <section class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('stockAdjustmentsPage.visibleAdjustments') }}</div>
        <div class="stat-value">{{ filteredItems.length }}</div>
        <div class="stat-note">{{ t('stockAdjustmentsPage.visibleAdjustmentsNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('stockAdjustmentsPage.lost') }}</div>
        <div class="stat-value">{{ countByReason('LOST') }}</div>
        <div class="stat-note">{{ t('stockAdjustmentsPage.lostNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('stockAdjustmentsPage.damaged') }}</div>
        <div class="stat-value">{{ countByReason('DAMAGED') }}</div>
        <div class="stat-note">{{ t('stockAdjustmentsPage.damagedNote') }}</div>
      </div>
    </section>

    <section class="toolbar-card">
      <div class="toolbar-grid toolbar-grid-4">
        <div class="search-box">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('stockAdjustmentsPage.searchPlaceholder')"
          />
        </div>

        <select v-model="reasonFilter" class="filter-select">
          <option value="">{{ t('stockAdjustmentsPage.allReasons') }}</option>
          <option value="LOST">{{ t('stockAdjustmentsPage.lost') }}</option>
          <option value="DAMAGED">{{ t('stockAdjustmentsPage.damaged') }}</option>
          <option value="OTHER">{{ t('stockAdjustmentsPage.other') }}</option>
        </select>

        <input v-model="dateFilter" type="date" class="filter-select" />

        <button class="reset-btn" @click="resetFilters">{{ t('common.reset') }}</button>
      </div>
    </section>

    <section class="table-card">
      <div class="table-header">
        <div>
          <h2>{{ t('stockAdjustmentsPage.stockAdjustmentList') }}</h2>
          <p>{{ t('stockAdjustmentsPage.adjustmentsFound', { count: filteredItems.length }) }}</p>
        </div>
      </div>

      <div v-if="error" class="alert-error">
        {{ error }}
      </div>

      <div class="table-wrap" v-if="filteredItems.length">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ t('stockAdjustmentsPage.reference') }}</th>
              <th>{{ t('stockAdjustmentsPage.product') }}</th>
              <th>{{ t('stockAdjustmentsPage.oldStock') }}</th>
              <th>{{ t('stockAdjustmentsPage.newStock') }}</th>
              <th>{{ t('stockAdjustmentsPage.difference') }}</th>
              <th>{{ t('stockAdjustmentsPage.reason') }}</th>
              <th>{{ t('stockAdjustmentsPage.adjustedBy') }}</th>
              <th>{{ t('stockAdjustmentsPage.adjustedAt') }}</th>
              <th>{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="item in filteredItems" :key="item.id">
              <td>
                <div class="ref-cell">
                  <div class="ref-main">SA{{ String(item.id).padStart(10, '0') }}</div>
                  <div class="ref-sub">{{ t('stockAdjustmentsPage.adjustment') }}</div>
                </div>
              </td>

              <td>
                <div class="title-main">{{ item.product_name || '-' }}</div>
              </td>

              <td>{{ item.old_stock }}</td>
              <td>{{ item.new_stock }}</td>
              <td>
                <span :class="['diff-badge', diffClass(item)]">
                  {{ formatDifference(item) }}
                </span>
              </td>

              <td>
                <span class="status-badge" :class="reasonClass(item.reason)">
                  {{ formatReason(item.reason) }}
                </span>
              </td>

              <td>{{ item.adjusted_by_name || '-' }}</td>
              <td>{{ formatDateTime(item.adjusted_at) }}</td>

              <td>
                <div class="action-buttons">
                  <button class="btn-view" @click="openViewModal(item)">{{ t('common.view') }}</button>
                  <button class="btn-edit" @click="openEditModal(item)">{{ t('common.edit') }}</button>
                  <button class="btn-delete" @click="deleteItem(item.id)">{{ t('common.delete') }}</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else-if="!loading" class="empty-state">
        <h3>{{ t('stockAdjustmentsPage.noStockAdjustmentsTitle') }}</h3>
        <p>{{ t('stockAdjustmentsPage.noStockAdjustmentsSubtitle') }}</p>
      </div>

      <div v-if="loading" class="loading-state">
        {{ t('stockAdjustmentsPage.loadingStockAdjustments') }}
      </div>
    </section>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-card modal-card-wide">
        <div class="modal-header">
          <div>
            <h2>{{ isEditMode ? t('stockAdjustmentsPage.editStockAdjustmentTitle') : t('stockAdjustmentsPage.addStockAdjustmentTitle') }}</h2>
            <p>{{ t('stockAdjustmentsPage.stockAdjustmentFormSubtitle') }}</p>
          </div>
          <button class="close-btn" @click="closeModal">×</button>
        </div>

        <div class="modal-body">
          <div class="form-grid two-col">
            <div class="form-group">
              <label>{{ t('stockAdjustmentsPage.product') }} <span class="required">*</span></label>
              <select v-model="form.product" class="form-input">
                <option value="">{{ t('stockAdjustmentsPage.selectProduct') }}</option>
                <option
                  v-for="product in productOptions"
                  :key="product.id"
                  :value="product.id"
                >
                  {{ product.label }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>{{ t('stockAdjustmentsPage.reason') }} <span class="required">*</span></label>
              <select v-model="form.reason" class="form-input">
                <option value="">{{ t('stockAdjustmentsPage.selectReason') }}</option>
                <option value="LOST">{{ t('stockAdjustmentsPage.lost') }}</option>
                <option value="DAMAGED">{{ t('stockAdjustmentsPage.damaged') }}</option>
                <option value="OTHER">{{ t('stockAdjustmentsPage.other') }}</option>
              </select>
            </div>

            <div class="form-group">
              <label>{{ t('stockAdjustmentsPage.currentOldStock') }}</label>
              <input
                :value="displayOldStock"
                type="text"
                class="form-input readonly-input"
                readonly
              />
            </div>

            <div class="form-group">
              <label>{{ t('stockAdjustmentsPage.newStock') }} <span class="required">*</span></label>
              <input
                v-model.number="form.new_stock"
                type="number"
                class="form-input"
                placeholder="0"
              />
            </div>

            <div class="form-group form-group-full">
              <label>{{ t('common.note') }}</label>
              <textarea
                v-model="form.note"
                class="form-input textarea"
                rows="4"
                :placeholder="t('stockAdjustmentsPage.notePlaceholder')"
              ></textarea>
            </div>
          </div>

          <div class="modal-actions">
            <button class="secondary-btn" @click="closeModal">{{ t('common.cancel') }}</button>
            <button class="save-btn" @click="saveItem" :disabled="saving">
              {{ saving ? t('productsPage.saving') : t('common.save') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showViewModal" class="modal-overlay" @click.self="closeViewModal">
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2>{{ t('stockAdjustmentsPage.stockAdjustmentDetailTitle') }}</h2>
            <p>{{ t('stockAdjustmentsPage.stockAdjustmentDetailSubtitle') }}</p>
          </div>
          <button class="close-btn" @click="closeViewModal">×</button>
        </div>

        <div class="modal-body" v-if="viewItem">
          <div class="detail-grid">
            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.reference') }}</div>
              <div class="detail-value">
                SA{{ String(viewItem.id).padStart(10, '0') }}
              </div>
            </div>

            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.product') }}</div>
              <div class="detail-value">{{ viewItem.product_name || '-' }}</div>
            </div>

            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.oldStock') }}</div>
              <div class="detail-value">{{ viewItem.old_stock }}</div>
            </div>

            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.newStock') }}</div>
              <div class="detail-value">{{ viewItem.new_stock }}</div>
            </div>

            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.difference') }}</div>
              <div class="detail-value">{{ formatDifference(viewItem) }}</div>
            </div>

            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.reason') }}</div>
              <div class="detail-value">
                <span class="status-badge" :class="reasonClass(viewItem.reason)">
                  {{ formatReason(viewItem.reason) }}
                </span>
              </div>
            </div>

            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.adjustedBy') }}</div>
              <div class="detail-value">{{ viewItem.adjusted_by_name || '-' }}</div>
            </div>

            <div class="detail-box">
              <div class="detail-label">{{ t('stockAdjustmentsPage.adjustedAt') }}</div>
              <div class="detail-value">{{ formatDateTime(viewItem.adjusted_at) }}</div>
            </div>

            <div class="detail-box detail-box-full">
              <div class="detail-label">{{ t('common.note') }}</div>
              <div class="detail-value">{{ viewItem.note || '-' }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/services/api'
import { getApiErrorMessage } from '@/utils/apiError'
import { ENDPOINTS } from '@/services/endpoints'
import { normalizeApiList } from '@/utils/apiData'

type ReasonType = 'LOST' | 'DAMAGED' | 'OTHER' | string

type StockAdjustment = {
  id: number
  product: number | null
  product_name: string
  old_stock: number
  new_stock: number
  reason: string
  note: string
  adjusted_at: string
  adjusted_by: number | null
  adjusted_by_name: string
}

type ProductOption = {
  id: number
  name: string
  barcode?: string
  stock?: number | string | null
  label: string
}

const { t, locale } = useI18n()

const stockAdjustments = ref<StockAdjustment[]>([])
const productOptions = ref<ProductOption[]>([])

const loading = ref(false)
const saving = ref(false)
const error = ref('')

const search = ref('')
const reasonFilter = ref('')
const dateFilter = ref('')

const showModal = ref(false)
const showViewModal = ref(false)
const isEditMode = ref(false)
const editingId = ref<number | null>(null)
const viewItem = ref<StockAdjustment | null>(null)

const form = reactive({
  product: '' as number | '' | string,
  new_stock: 0 as number | string,
  reason: '' as ReasonType | '',
  note: '',
})

const filteredItems = computed(() => {
  let results = [...stockAdjustments.value]
  const keyword = search.value.trim().toLowerCase()

  if (keyword) {
    results = results.filter((item) =>
      (item.product_name || '').toLowerCase().includes(keyword) ||
      (item.adjusted_by_name || '').toLowerCase().includes(keyword) ||
      (item.reason || '').toLowerCase().includes(keyword)
    )
  }

  if (reasonFilter.value) {
    results = results.filter((item) => item.reason === reasonFilter.value)
  }

  if (dateFilter.value) {
    results = results.filter((item) =>
      (item.adjusted_at || '').startsWith(dateFilter.value)
    )
  }

  return results
})

const selectedProduct = computed(() => {
  const productId = Number(form.product)
  if (!productId) return null
  return productOptions.value.find((item) => item.id === productId) || null
})

const displayOldStock = computed(() => {
  if (isEditMode.value && editingId.value !== null) {
    const existing = stockAdjustments.value.find((item) => item.id === editingId.value)
    if (existing) return String(existing.old_stock)
  }

  if (selectedProduct.value?.stock !== undefined && selectedProduct.value?.stock !== null) {
    return String(selectedProduct.value.stock)
  }

  return '-'
})

function getDateLocale() {
  if (locale.value === 'id') return 'id-ID'
  return 'en-US'
}

function normalizeStockAdjustment(raw: any): StockAdjustment {
  return {
    id: Number(raw?.id ?? 0),
    product: raw?.product ?? null,
    product_name: raw?.product_name ?? '',
    old_stock: Number(raw?.old_stock ?? 0),
    new_stock: Number(raw?.new_stock ?? 0),
    reason: raw?.reason ?? '',
    note: raw?.note ?? '',
    adjusted_at: raw?.adjusted_at ?? '',
    adjusted_by: raw?.adjusted_by ?? null,
    adjusted_by_name: raw?.adjusted_by_name ?? '',
  }
}

function normalizeProducts(payload: any): ProductOption[] {
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.results)
      ? payload.results
      : []

  return rows.map((item: any) => {
    const id = Number(item?.id ?? 0)
    const name = item?.name ?? item?.product_name ?? `Product #${id}`
    const barcode = item?.barcode ?? ''
    const stock = item?.stock ?? item?.current_stock ?? item?.quantity ?? null

    return {
      id,
      name,
      barcode,
      stock,
      label: barcode ? `${name} (${barcode})` : name,
    }
  })
}

async function fetchProducts() {
  try {
    const response = await api.get(ENDPOINTS.PRODUCTS)
    productOptions.value = normalizeProducts(response.data)
  } catch (err) {
    console.error('Failed to fetch products:', err)
    productOptions.value = []
  }
}

async function fetchStockAdjustments() {
  loading.value = true
  error.value = ''

  try {
    const response = await api.get(ENDPOINTS.STOCK_ADJUSTMENTS)
    const rows = normalizeApiList(response.data)
    stockAdjustments.value = rows.map(normalizeStockAdjustment)
  } catch (err: any) {
    console.error('Failed to fetch stock adjustments:', err)
    error.value =
      err?.response?.data?.detail ||
      t('stockAdjustmentsPage.failedLoad')
    stockAdjustments.value = []
  } finally {
    loading.value = false
  }
}

function countByReason(reason: ReasonType) {
  return filteredItems.value.filter((item) => item.reason === reason).length
}

function resetFilters() {
  search.value = ''
  reasonFilter.value = ''
  dateFilter.value = ''
}

function resetForm() {
  form.product = ''
  form.new_stock = 0
  form.reason = ''
  form.note = ''
}

function openAddModal() {
  resetForm()
  isEditMode.value = false
  editingId.value = null
  showModal.value = true
}

function openEditModal(item: StockAdjustment) {
  form.product = item.product ?? ''
  form.new_stock = item.new_stock
  form.reason = item.reason || ''
  form.note = item.note || ''

  editingId.value = item.id
  isEditMode.value = true
  showModal.value = true
}

function openViewModal(item: StockAdjustment) {
  viewItem.value = item
  showViewModal.value = true
}

function closeModal() {
  showModal.value = false
}

function closeViewModal() {
  showViewModal.value = false
  viewItem.value = null
}

function validateForm() {
  if (!form.product) {
    alert(t('stockAdjustmentsPage.productRequired'))
    return false
  }

  if (form.new_stock === '' || form.new_stock === null || form.new_stock === undefined) {
    alert(t('stockAdjustmentsPage.newStockRequired'))
    return false
  }

  if (!form.reason || !String(form.reason).trim()) {
    alert(t('stockAdjustmentsPage.reasonRequired'))
    return false
  }

  return true
}

async function saveItem() {
  if (!validateForm()) return

  saving.value = true

  const payload = {
    product: Number(form.product),
    new_stock: Number(form.new_stock),
    reason: String(form.reason).trim(),
    note: form.note.trim(),
  }

  try {
    if (isEditMode.value && editingId.value !== null) {
      await api.put(
        `${ENDPOINTS.STOCK_ADJUSTMENTS}${editingId.value}/`,
        payload
      )
    } else {
      await api.post(ENDPOINTS.STOCK_ADJUSTMENTS, payload)
    }

    closeModal()
    await Promise.all([fetchStockAdjustments(), fetchProducts()])
  } catch (err: any) {
    console.error('Failed to save stock adjustment:', err)
    alert(getApiErrorMessage(err, t('stockAdjustmentsPage.failedSave'), { allFields: true }))
  } finally {
    saving.value = false
  }
}

async function deleteItem(id: number) {
  if (!window.confirm(t('stockAdjustmentsPage.deleteConfirm'))) return

  try {
    await api.delete(`${ENDPOINTS.STOCK_ADJUSTMENTS}${id}/`)
    await Promise.all([fetchStockAdjustments(), fetchProducts()])
  } catch (err: any) {
    console.error('Failed to delete stock adjustment:', err)
    alert(
      err?.response?.data?.detail ||
      t('stockAdjustmentsPage.failedDelete')
    )
  }
}

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value || '-'

  return new Intl.DateTimeFormat(getDateLocale(), {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function formatDifference(item: StockAdjustment) {
  const diff = Number(item.new_stock) - Number(item.old_stock)
  if (diff > 0) return `+${diff}`
  return `${diff}`
}

function diffClass(item: StockAdjustment) {
  const diff = Number(item.new_stock) - Number(item.old_stock)
  return {
    positive: diff > 0,
    negative: diff < 0,
    neutral: diff === 0,
  }
}

function reasonClass(reason: ReasonType) {
  return {
    cancelled: reason === 'LOST',
    unpaid: reason === 'DAMAGED',
    info: reason === 'OTHER',
  }
}

function formatReason(reason: string) {
  switch (reason) {
    case 'LOST':
      return t('stockAdjustmentsPage.lost')
    case 'DAMAGED':
      return t('stockAdjustmentsPage.damaged')
    case 'OTHER':
      return t('stockAdjustmentsPage.other')
    default:
      return reason || '-'
  }
}

onMounted(async () => {
  await Promise.all([fetchProducts(), fetchStockAdjustments()])
})
</script>

<style scoped>
.dashboard-page {
  padding: 28px;
  background: var(--surface-subtle);
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 22px;
}

.page-title {
  margin: 0;
  font-size: 32px;
  line-height: 1.15;
  font-weight: 700;
  color: var(--text-primary);
}

.page-subtitle {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.6;
}

.breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 14px;
  margin-top: 12px;
}

.breadcrumb .active {
  color: var(--brand-600);
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.add-btn,
.refresh-btn {
  border: none;
  color: var(--text-on-brand);
  padding: 14px 22px;
  border-radius: 16px;
  font-weight: 600;
  font-size: 1rem;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.add-btn {
  background: var(--brand-600);
  box-shadow: 0 10px 20px color-mix(in srgb, var(--brand-600) 18%, transparent);
}

.refresh-btn {
  background: var(--brand-600);
}

.refresh-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.add-btn span {
  font-size: 1.3rem;
  line-height: 1;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 22px;
}

.stat-card {
  background: var(--surface);
  border-radius: 22px;
  padding: 20px 22px;
  border: 1px solid var(--stroke-soft);
}

.stat-label {
  font-size: 0.98rem;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 6px;
}

.stat-note {
  color: var(--text-tertiary);
  font-size: 0.95rem;
}

.toolbar-card {
  background: var(--surface);
  border-radius: 22px;
  padding: 18px;
  margin-bottom: 22px;
  border: 1px solid var(--stroke-soft);
}

.toolbar-grid {
  display: grid;
  gap: 14px;
  align-items: center;
}

.toolbar-grid-4 {
  grid-template-columns: 1.8fr 1fr 0.9fr auto;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  background: var(--surface-subtle);
  padding: 0 14px;
}

.search-icon {
  color: var(--text-tertiary);
  font-size: 14px;
}

.search-box input {
  border: none;
  outline: none;
  background: transparent;
  width: 100%;
  font-size: 0.96rem;
  color: var(--text-body);
}

.filter-select {
  height: 48px;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  background: var(--surface-subtle);
  padding: 0 14px;
  font-size: 0.96rem;
  color: var(--text-body);
  outline: none;
}

.reset-btn {
  height: 48px;
  padding: 0 18px;
  border: none;
  border-radius: 14px;
  background: var(--surface-muted);
  color: var(--text-body);
  font-weight: 600;
  cursor: pointer;
}

.table-card {
  background: var(--surface);
  border-radius: 22px;
  border: 1px solid var(--stroke-soft);
  overflow: hidden;
}

.table-header {
  padding: 20px 20px 8px;
}

.table-header h2 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-primary);
}

.table-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
}

.table-wrap {
  overflow-x: auto;
  padding: 8px 18px 18px;
}

.data-table {
  width: 100%;
  min-width: 1200px;
  border-collapse: collapse;
}

.data-table th {
  text-align: left;
  padding: 14px 16px;
  font-size: 0.93rem;
  color: var(--text-secondary);
  font-weight: 600;
  border-bottom: 1px solid var(--stroke);
}

.data-table td {
  padding: 16px;
  vertical-align: middle;
  border-bottom: 1px solid var(--stroke-soft);
  color: var(--text-primary);
  font-size: 0.96rem;
}

.ref-main {
  color: var(--brand-600);
  font-weight: 700;
}

.ref-sub {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-top: 4px;
}

.title-main {
  font-weight: 600;
  color: var(--text-primary);
}

.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 92px;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 0.88rem;
  font-weight: 600;
}

.status-badge.cancelled {
  background: var(--danger-50);
  color: var(--danger-600);
}

.status-badge.unpaid {
  background: var(--warning-200);
  color: var(--warning-600);
}

.status-badge.info {
  background: var(--brand-50);
  color: var(--brand-600);
}

.diff-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 72px;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 700;
}

.diff-badge.positive {
  background: var(--success-50);
  color: var(--success-700);
}

.diff-badge.negative {
  background: var(--danger-50);
  color: var(--danger-600);
}

.diff-badge.neutral {
  background: var(--surface-muted);
  color: var(--text-body);
}

.action-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-view,
.btn-edit,
.btn-delete {
  height: 38px;
  padding: 0 14px;
  border-radius: 14px;
  background: var(--surface);
  font-weight: 600;
  cursor: pointer;
  font-size: 0.92rem;
}

.btn-view {
  border: 1px solid var(--brand-200);
  color: var(--brand-600);
}

.btn-edit {
  border: 1px solid var(--warning-200);
  color: var(--warning-600);
}

.btn-delete {
  border: 1px solid var(--danger-200);
  color: var(--danger-600);
}

.empty-state,
.loading-state {
  padding: 48px 20px;
  text-align: center;
}

.empty-state h3 {
  margin: 0 0 8px;
  color: var(--text-primary);
}

.empty-state p {
  margin: 0;
  color: var(--text-secondary);
}

.loading-state {
  color: var(--text-body);
  font-weight: 600;
}

.alert-error {
  margin: 0 20px 16px;
  background: var(--danger-50);
  color: var(--danger-600);
  padding: 14px 16px;
  border-radius: 14px;
  font-weight: 600;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 1000;
}

.modal-card {
  width: min(760px, 100%);
  background: var(--surface);
  border-radius: 22px;
  overflow: hidden;
}

.modal-card-wide {
  width: min(920px, 100%);
}

.modal-header {
  padding: 20px 22px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--stroke-soft);
}

.modal-header h2 {
  margin: 0;
  color: var(--text-primary);
}

.modal-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
}

.close-btn {
  border: none;
  background: var(--surface-subtle);
  width: 40px;
  height: 40px;
  border-radius: 12px;
  cursor: pointer;
  font-size: 1.4rem;
}

.modal-body {
  padding: 22px;
}

.form-grid {
  display: grid;
  gap: 16px;
}

.two-col {
  grid-template-columns: 1fr 1fr;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group-full {
  grid-column: 1 / -1;
}

.form-group label {
  font-weight: 600;
  color: var(--text-body);
  font-size: 0.95rem;
}

.form-input {
  min-height: 46px;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  background: var(--surface-subtle);
  padding: 10px 14px;
  outline: none;
  font-size: 0.96rem;
  color: var(--text-body);
  box-sizing: border-box;
}

.readonly-input {
  color: var(--text-secondary);
  background: var(--surface-subtle);
}

.textarea {
  min-height: 110px;
  resize: vertical;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 22px;
}

.secondary-btn,
.save-btn {
  height: 46px;
  padding: 0 18px;
  border-radius: 14px;
  font-weight: 600;
  cursor: pointer;
  border: none;
}

.secondary-btn {
  background: var(--surface-muted);
  color: var(--text-body);
}

.save-btn {
  background: var(--brand-600);
  color: var(--text-on-brand);
}

.save-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.required {
  color: var(--danger-600);
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.detail-box {
  background: var(--surface-subtle);
  border: 1px solid var(--stroke);
  border-radius: 16px;
  padding: 16px;
}

.detail-box-full {
  grid-column: 1 / -1;
}

.detail-label {
  color: var(--text-secondary);
  font-size: 0.9rem;
  font-weight: 600;
  margin-bottom: 8px;
}

.detail-value {
  color: var(--text-primary);
  font-size: 1rem;
  font-weight: 600;
}

@media (max-width: 1100px) {
  .toolbar-grid-4,
  .stats-grid,
  .two-col,
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .detail-box-full {
    grid-column: auto;
  }
}

@media (max-width: 768px) {
  .dashboard-page {
    padding: 16px;
  }

  .page-title {
    font-size: 2.2rem;
  }

  .page-header {
    flex-direction: column;
    align-items: stretch;
  }

  .header-actions {
    width: 100%;
    flex-direction: column;
  }

  .add-btn,
  .refresh-btn {
    width: 100%;
    justify-content: center;
  }

  .modal-actions {
    flex-direction: column;
  }

  .secondary-btn,
  .save-btn {
    width: 100%;
  }
}
</style>

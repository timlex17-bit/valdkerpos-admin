<template>
  <section class="product-returns-page">
    <div class="page-header">
      <div class="page-title-wrap">
        <div>
          <h1 class="page-title">{{ t('productReturnsPage.title') }}</h1>
          <p class="page-subtitle">
            {{ t('productReturnsPage.subtitle') }}
          </p>
        </div>

        <nav class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span class="sep">/</span>
          <span>{{ t('common.pos') }}</span>
          <span class="sep">/</span>
          <span class="current">{{ t('productReturnsPage.title') }}</span>
        </nav>
      </div>

      <button class="btn btn-primary add-btn" @click="openCreateModal">
        <span class="btn-icon">＋</span>
        {{ t('productReturnsPage.addProductReturn') }}
      </button>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('productReturnsPage.visibleReturns') }}</div>
        <div class="stat-value">{{ filteredReturns.length }}</div>
        <div class="stat-note">{{ t('productReturnsPage.visibleReturnsNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('productReturnsPage.withCustomer') }}</div>
        <div class="stat-value">{{ returnsWithCustomer }}</div>
        <div class="stat-note">{{ t('productReturnsPage.withCustomerNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('productReturnsPage.latestReturn') }}</div>
        <div class="stat-value stat-truncate">{{ latestReturnLabel }}</div>
        <div class="stat-note">{{ t('productReturnsPage.latestReturnNote') }}</div>
      </div>
    </div>

    <div class="toolbar-card">
      <div class="toolbar-grid">
        <div class="search-box toolbar-item toolbar-search">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('productReturnsPage.searchPlaceholder')"
          />
        </div>

        <div class="toolbar-item">
          <input
            v-model="dateFilter"
            type="date"
            class="filter-input"
          />
        </div>

        <div class="toolbar-item">
          <select v-model="customerFilter" class="filter-select">
            <option value="">{{ t('productReturnsPage.allCustomers') }}</option>
            <option
              v-for="customer in uniqueCustomers"
              :key="customer.id"
              :value="customer.name"
            >
              {{ customer.name }}
            </option>
          </select>
        </div>

        <div class="toolbar-item toolbar-reset">
          <button class="btn btn-light" @click="resetFilters">
            {{ t('common.reset') }}
          </button>
        </div>
      </div>
    </div>

    <div class="table-card">
      <div class="table-header">
        <div>
          <h2>{{ t('productReturnsPage.returnList') }}</h2>
          <p>{{ t('productReturnsPage.returnsFound', { count: filteredReturns.length }) }}</p>
        </div>

        <div v-if="loading" class="table-meta">{{ t('productReturnsPage.loadingReturns') }}</div>
      </div>

      <div v-if="errorMessage" class="alert-error">
        {{ errorMessage }}
      </div>

      <div class="table-wrapper desktop-table">
        <table class="return-table">
          <thead>
            <tr>
              <th>{{ t('productReturnsPage.id') }}</th>
              <th>{{ t('productReturnsPage.invoice') }}</th>
              <th>{{ t('productReturnsPage.order') }}</th>
              <th>{{ t('productReturnsPage.customer') }}</th>
              <th>{{ t('productReturnsPage.items') }}</th>
              <th>{{ t('productReturnsPage.returnedAt') }}</th>
              <th>{{ t('productReturnsPage.returnedBy') }}</th>
              <th>{{ t('productReturnsPage.note') }}</th>
              <th class="text-right">{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="!loading && filteredReturns.length === 0">
              <td colspan="9" class="empty-cell">
                {{ t('productReturnsPage.noReturnsFound') }}
              </td>
            </tr>

            <tr v-for="item in filteredReturns" :key="item.id">
              <td>
                <span class="id-badge">#{{ item.id }}</span>
              </td>

              <td>
                <div class="order-block">
                  <div class="order-code">{{ item.invoice_number || '-' }}</div>
                  <div class="order-sub">{{ t('productReturnsPage.returnInvoice') }}</div>
                </div>
              </td>

              <td>
                <div class="order-block">
                  <div class="order-code">{{ item.order ?? '-' }}</div>
                  <div class="order-sub">{{ t('productReturnsPage.orderReference') }}</div>
                </div>
              </td>

              <td>
                <div class="customer-block">
                  <div class="customer-avatar">
                    {{ getInitials(item.customer_name || 'NA') }}
                  </div>
                  <div>
                    <div class="customer-name">{{ item.customer_name || '-' }}</div>
                    <div class="customer-sub">{{ t('productReturnsPage.customerText') }}</div>
                  </div>
                </div>
              </td>

              <td>
                <span class="item-count-badge">
                  {{ item.items.length }} {{ t('productReturnsPage.items') }}
                </span>
              </td>

              <td>
                <div class="cell-primary">
                  {{ formatDateTimeDisplay(item.returned_at) }}
                </div>
              </td>

              <td>
                <div class="cell-primary">
                  {{ resolveReturnedByName(item.returned_by) }}
                </div>
              </td>

              <td class="note-cell">{{ item.note || '-' }}</td>

              <td class="text-right">
                <div class="row-actions">
                  <button class="btn btn-sm btn-outline" @click="openViewModal(item)">
                    {{ t('common.view') }}
                  </button>
                  <button class="btn btn-sm btn-warning" @click="openEditModal(item)">
                    {{ t('common.edit') }}
                  </button>
                  <button
                    class="btn btn-sm btn-danger"
                    :disabled="submitting"
                    @click="removeReturn(item.id)"
                  >
                    {{ t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mobile-list">
        <div v-if="!loading && filteredReturns.length === 0" class="mobile-empty">
          {{ t('productReturnsPage.noReturnsFound') }}
        </div>

        <div
          v-for="item in filteredReturns"
          :key="item.id"
          class="mobile-card"
        >
          <div class="mobile-card-top">
            <div class="mobile-card-head-left">
              <div class="order-code">{{ item.invoice_number || '-' }}</div>
              <div class="customer-sub">{{ t('productReturnsPage.returnNumber', { id: item.id }) }}</div>
            </div>

            <span class="mobile-time">
              {{ formatDateShort(item.returned_at) }}
            </span>
          </div>

          <div class="mobile-customer-row">
            <div class="customer-avatar">
              {{ getInitials(item.customer_name || 'NA') }}
            </div>
            <div>
              <div class="customer-name">{{ item.customer_name || '-' }}</div>
              <div class="customer-sub">{{ t('productReturnsPage.customerText') }}</div>
            </div>
          </div>

          <div class="mobile-info-grid">
            <div class="info-item">
              <span class="label">{{ t('productReturnsPage.order') }}</span>
              <span class="value">{{ item.order ?? '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('productReturnsPage.items') }}</span>
              <span class="value">{{ item.items.length }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('productReturnsPage.returnedBy') }}</span>
              <span class="value value-strong">{{ resolveReturnedByName(item.returned_by) }}</span>
            </div>

            <div class="info-item full">
              <span class="label">{{ t('productReturnsPage.returnedAt') }}</span>
              <span class="value value-strong">{{ formatDateTimeDisplay(item.returned_at) }}</span>
            </div>
            <div class="info-item full">
              <span class="label">{{ t('productReturnsPage.note') }}</span>
              <span class="value">{{ item.note || '-' }}</span>
            </div>
          </div>

          <div class="mobile-actions">
            <button class="btn btn-sm btn-outline" @click="openViewModal(item)">
              {{ t('common.view') }}
            </button>
            <button class="btn btn-sm btn-warning" @click="openEditModal(item)">
              {{ t('common.edit') }}
            </button>
            <button class="btn btn-sm btn-danger" @click="removeReturn(item.id)">
              {{ t('common.delete') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <transition name="fade">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-card modal-lg">
          <div class="modal-header">
            <div>
              <h3>
                {{
                  modalMode === 'create'
                    ? t('productReturnsPage.addReturnTitle')
                    : modalMode === 'edit'
                    ? t('productReturnsPage.editReturnTitle')
                    : t('productReturnsPage.returnDetailTitle')
                }}
              </h3>
              <p>
                {{
                  modalMode === 'view'
                    ? t('productReturnsPage.viewReturnInformation')
                    : t('productReturnsPage.fillReturnForm')
                }}
              </p>
            </div>

            <button class="modal-close" @click="closeModal">×</button>
          </div>

          <div class="modal-body">
            <form class="return-form" @submit.prevent="saveReturn">
              <div class="form-grid">
                <div class="form-group">
                  <label>{{ t('productReturnsPage.order') }}</label>
                  <input
                    v-model.number="form.order"
                    type="number"
                    :placeholder="t('productReturnsPage.orderPlaceholder')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('productReturnsPage.customer') }}</label>
                  <select
                    v-model="form.customer_id"
                    :disabled="modalMode === 'view'"
                  >
                    <option :value="null">{{ t('productReturnsPage.selectCustomer') }}</option>
                    <option
                      v-for="customer in customers"
                      :key="customer.id"
                      :value="customer.id"
                    >
                      {{ customer.name }}
                    </option>
                  </select>
                </div>

                <div class="form-group full">
                  <label>{{ t('productReturnsPage.note') }}</label>
                  <textarea
                    v-model="form.note"
                    rows="4"
                    :placeholder="t('productReturnsPage.notePlaceholder')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('productReturnsPage.returnDate') }} <span>*</span></label>
                  <input
                    v-model="returnedDate"
                    type="date"
                    :disabled="modalMode === 'view'"
                    @input="syncReturnedAt"
                  />
                  <button
                    v-if="modalMode !== 'view'"
                    type="button"
                    class="quick-link"
                    @click="setTodayDate"
                  >
                    {{ t('productReturnsPage.today') }}
                  </button>
                </div>

                <div class="form-group">
                  <label>{{ t('productReturnsPage.returnTime') }} <span>*</span></label>
                  <input
                    v-model="returnedTime"
                    type="time"
                    step="1"
                    :disabled="modalMode === 'view'"
                    @input="syncReturnedAt"
                  />
                  <button
                    v-if="modalMode !== 'view'"
                    type="button"
                    class="quick-link"
                    @click="setNowTime"
                  >
                    {{ t('productReturnsPage.now') }}
                  </button>
                </div>

                <div class="form-group">
                  <label>{{ t('productReturnsPage.combinedReturnedAt') }}</label>
                  <input
                    :value="form.returned_at"
                    type="text"
                    disabled
                  />
                </div>
              </div>

              <div class="items-section">
                <div class="items-header">
                  <div>
                    <h4>{{ t('productReturnsPage.returnItemsTitle') }}</h4>
                    <p>{{ t('productReturnsPage.returnItemsSubtitle') }}</p>
                  </div>

                  <button
                    v-if="modalMode !== 'view'"
                    type="button"
                    class="btn btn-light btn-sm"
                    @click="addItemRow"
                  >
                    {{ t('productReturnsPage.addItem') }}
                  </button>
                </div>

                <div v-if="form.items.length === 0" class="empty-items">
                  {{ t('productReturnsPage.noReturnItemsYet') }}
                </div>

                <div
                  v-for="(item, index) in form.items"
                  :key="item.uid"
                  class="item-row"
                >
                  <div class="item-grid">
                    <div class="form-group">
                      <label>{{ t('productReturnsPage.product') }} <span>*</span></label>
                      <select
                        v-model="item.product_id"
                        :disabled="modalMode === 'view'"
                      >
                        <option :value="null">{{ t('productReturnsPage.selectProduct') }}</option>
                        <option
                          v-for="product in products"
                          :key="product.id"
                          :value="product.id"
                        >
                          {{ product.name }}
                        </option>
                      </select>
                    </div>

                    <div class="form-group">
                      <label>{{ t('productReturnsPage.quantity') }} <span>*</span></label>
                      <input
                        v-model.number="item.quantity"
                        type="number"
                        min="1"
                        step="1"
                        :disabled="modalMode === 'view'"
                        placeholder="1"
                      />
                    </div>

                    <div class="form-group">
                      <label>{{ t('productReturnsPage.unitPrice') }}</label>
                      <input
                        v-model.number="item.unit_price"
                        type="number"
                        min="0"
                        step="0.01"
                        :disabled="modalMode === 'view'"
                        placeholder="0.00"
                      />
                    </div>

                    <div
                      v-if="modalMode !== 'view'"
                      class="form-group item-remove-wrap"
                    >
                      <label>&nbsp;</label>
                      <button
                        type="button"
                        class="btn btn-danger btn-sm"
                        @click="removeItemRow(index)"
                      >
                        {{ t('productReturnsPage.remove') }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div v-if="modalMode !== 'view'" class="modal-footer">
                <button type="button" class="btn btn-light modal-btn" @click="closeModal">
                  {{ t('common.cancel') }}
                </button>
                <button type="submit" class="btn btn-primary modal-btn" :disabled="submitting">
                  {{
                    submitting
                      ? t('productReturnsPage.saving')
                      : modalMode === 'create'
                        ? t('productReturnsPage.saveReturn')
                        : t('productReturnsPage.updateReturn')
                  }}
                </button>
              </div>

              <div v-else class="modal-footer">
                <button type="button" class="btn btn-primary modal-btn" @click="closeModal">
                  {{ t('common.close') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/services/api'
import { getApiErrorMessage } from '@/utils/apiError'
import { ENDPOINTS } from '@/services/endpoints'
import { normalizeApiList } from '@/utils/apiData'

type ModalMode = 'create' | 'edit' | 'view'

type ApiCustomer = {
  id: number
  name?: string
  display_name?: string
  full_name?: string
}

type ApiReturnedBy = {
  id?: number
  username?: string
  display_name?: string
  name?: string
  full_name?: string
  first_name?: string
  last_name?: string
}

type ApiReturnItem = {
  id?: number
  product_id?: number | null
  product?: number | null
  product_name?: string
  quantity?: number | string
  unit_price?: number | string
}

type ProductReturnRow = {
  id: number
  order: number | null
  invoice_number: string
  customer: ApiCustomer | null
  customer_name: string
  note: string
  returned_at: string
  returned_by: ApiReturnedBy | string | null
  returned_by_name: string
  items: ApiReturnItem[]
}

type CustomerOption = {
  id: number
  name: string
}

type ProductOption = {
  id: number
  name: string
}

type FormItem = {
  uid: string
  id?: number
  product_id: number | null
  quantity: number
  unit_price: number | null
}

const { t, locale } = useI18n()

const search = ref('')
const dateFilter = ref('')
const customerFilter = ref('')
const showModal = ref(false)
const modalMode = ref<ModalMode>('create')
const editingId = ref<number | null>(null)
const loading = ref(false)
const submitting = ref(false)
const errorMessage = ref('')

const returnedDate = ref('')
const returnedTime = ref('')

const productReturns = ref<ProductReturnRow[]>([])
const customers = ref<CustomerOption[]>([])
const products = ref<ProductOption[]>([])

const form = reactive({
  order: null as number | null,
  customer_id: null as number | null,
  note: '',
  returned_at: '',
  items: [] as FormItem[],
})

function currentDateLocale() {
  const current = String(locale.value || 'en').toLowerCase()
  if (current === 'id') return 'id-ID'
  if (current === 'tet') return 'pt-PT'
  return 'en-US'
}

function resolveCustomerName(customer: any) {
  if (!customer) return ''
  if (typeof customer === 'string') return customer
  return customer.name || customer.display_name || customer.full_name || ''
}

function resolveReturnedByName(returnedBy: any) {
  if (!returnedBy) return '-'

  if (typeof returnedBy === 'string') {
    return returnedBy || '-'
  }

  if (typeof returnedBy === 'object') {
    return (
      returnedBy.display_name ||
      returnedBy.username ||
      returnedBy.name ||
      returnedBy.full_name ||
      [returnedBy.first_name, returnedBy.last_name].filter(Boolean).join(' ') ||
      '-'
    )
  }

  return '-'
}

function normalizeReturn(item: any): ProductReturnRow {
  return {
    id: Number(item?.id || 0),
    order: item?.order ?? null,
    invoice_number: item?.invoice_number || '',
    customer: item?.customer || null,
    customer_name: resolveCustomerName(item?.customer),
    note: item?.note || '',
    returned_at: item?.returned_at || '',
    returned_by: item?.returned_by || null,
    returned_by_name: resolveReturnedByName(item?.returned_by),
    items: Array.isArray(item?.items) ? item.items : [],
  }
}

const uniqueCustomers = computed(() => {
  const map = new Map<number, CustomerOption>()

  productReturns.value.forEach((item) => {
    if (item.customer?.id) {
      map.set(item.customer.id, {
        id: item.customer.id,
        name: item.customer_name || `Customer #${item.customer.id}`,
      })
    }
  })

  return Array.from(map.values())
})

const filteredReturns = computed(() => {
  let result = [...productReturns.value]
  const q = search.value.trim().toLowerCase()

  if (q) {
    result = result.filter((item) => {
      return (
        String(item.id).toLowerCase().includes(q) ||
        String(item.order ?? '').toLowerCase().includes(q) ||
        String(item.invoice_number ?? '').toLowerCase().includes(q) ||
        String(item.customer_name ?? '').toLowerCase().includes(q) ||
        String(resolveReturnedByName(item.returned_by)).toLowerCase().includes(q) ||
        String(item.note ?? '').toLowerCase().includes(q) ||
        String(item.returned_at ?? '').toLowerCase().includes(q)
      )
    })
  }

  if (dateFilter.value) {
    result = result.filter((item) => String(item.returned_at || '').slice(0, 10) === dateFilter.value)
  }

  if (customerFilter.value) {
    result = result.filter((item) => item.customer_name === customerFilter.value)
  }

  return result
})

const returnsWithCustomer = computed(() => {
  return productReturns.value.filter((item) => String(item.customer_name || '').trim().length > 0).length
})

const latestReturnLabel = computed(() => {
  if (!filteredReturns.value.length) return '-'

  const sorted = [...filteredReturns.value].sort((a, b) => {
    const aTime = new Date(a.returned_at || '').getTime()
    const bTime = new Date(b.returned_at || '').getTime()
    return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime)
  })

  return sorted[0]?.invoice_number || '-'
})

function emptyItemRow(): FormItem {
  return {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    product_id: null,
    quantity: 1,
    unit_price: 0,
  }
}

function resetForm() {
  form.order = null
  form.customer_id = null
  form.note = ''
  form.returned_at = ''
  form.items = [emptyItemRow()]
  returnedDate.value = ''
  returnedTime.value = ''
}

function fillForm(item: ProductReturnRow) {
  form.order = item.order
  form.customer_id = item.customer?.id ?? null
  form.note = item.note || ''
  form.returned_at = item.returned_at || ''

  form.items = (item.items || []).map((row, index) => ({
    uid: `${item.id}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    id: row.id,
    product_id: row.product_id ?? row.product ?? null,
    quantity: Number(row.quantity || 1),
    unit_price:
      row.unit_price !== undefined && row.unit_price !== null
        ? Number(row.unit_price)
        : 0,
  }))

  if (form.items.length === 0) {
    form.items = [emptyItemRow()]
  }

  if (item.returned_at) {
    const dt = new Date(item.returned_at)
    if (!Number.isNaN(dt.getTime())) {
      returnedDate.value = toDateInputValue(dt)
      returnedTime.value = toTimeInputValue(dt, true)
      syncReturnedAt()
    } else {
      returnedDate.value = String(item.returned_at).slice(0, 10)
      returnedTime.value = String(item.returned_at).slice(11, 19) || '00:00:00'
    }
  } else {
    returnedDate.value = ''
    returnedTime.value = ''
  }
}

function openCreateModal() {
  modalMode.value = 'create'
  editingId.value = null
  resetForm()
  setTodayDate()
  setNowTime()
  showModal.value = true
}

function openEditModal(item: ProductReturnRow) {
  modalMode.value = 'edit'
  editingId.value = item.id
  fillForm(item)
  showModal.value = true
}

function openViewModal(item: ProductReturnRow) {
  modalMode.value = 'view'
  editingId.value = item.id
  fillForm(item)
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingId.value = null
  resetForm()
}

function resetFilters() {
  search.value = ''
  dateFilter.value = ''
  customerFilter.value = ''
}

function addItemRow() {
  form.items.push(emptyItemRow())
}

function removeItemRow(index: number) {
  if (form.items.length === 1) {
    form.items = [emptyItemRow()]
    return
  }
  form.items.splice(index, 1)
}

function syncReturnedAt() {
  if (!returnedDate.value) {
    form.returned_at = ''
    return
  }

  const time = returnedTime.value || '00:00:00'
  const normalizedTime = time.length === 5 ? `${time}:00` : time
  form.returned_at = `${returnedDate.value}T${normalizedTime}`
}

function setTodayDate() {
  const now = new Date()
  returnedDate.value = toDateInputValue(now)
  syncReturnedAt()
}

function setNowTime() {
  const now = new Date()
  returnedTime.value = toTimeInputValue(now, true)
  syncReturnedAt()
}

function toDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toTimeInputValue(date: Date, withSeconds = false) {
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return withSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`
}

function formatDateTimeDisplay(value: any) {
  if (!value) return '-'

  const raw = String(value).trim()
  if (!raw) return '-'

  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) {
    return raw
  }

  return d.toLocaleString(currentDateLocale(), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
}

function formatDateShort(value: any) {
  if (!value) return '-'

  const raw = String(value).trim()
  if (!raw) return '-'

  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return raw

  return d.toLocaleDateString(currentDateLocale(), {
    month: 'short',
    day: 'numeric',
  })
}

function getInitials(name: unknown) {
  const safe = String(name || 'NA')
  return (
    safe
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'NA'
  )
}

function validateForm() {
  syncReturnedAt()

  if (!form.returned_at.trim()) {
    alert(t('productReturnsPage.returnedDateTimeRequired'))
    return false
  }

  if (!Array.isArray(form.items) || form.items.length === 0) {
    alert(t('productReturnsPage.returnItemRequired'))
    return false
  }

  for (const item of form.items) {
    if (!item.product_id) {
      alert(t('productReturnsPage.eachItemMustHaveProduct'))
      return false
    }
    if (!item.quantity || Number(item.quantity) <= 0) {
      alert(t('productReturnsPage.eachItemQuantityMustBeGreaterThanZero'))
      return false
    }
  }

  return true
}

function buildPayload() {
  return {
    order: form.order || null,
    customer_id: form.customer_id || null,
    note: form.note.trim(),
    items: form.items.map((item) => ({
      product_id: item.product_id,
      quantity: Number(item.quantity),
      unit_price: item.unit_price !== null ? Number(item.unit_price) : 0,
    })),
  }
}

async function fetchReturns() {
  loading.value = true
  errorMessage.value = ''

  try {
    const { data } = await api.get(ENDPOINTS.PRODUCT_RETURNS)
    productReturns.value = normalizeApiList(data).map(normalizeReturn)
  } catch (error: any) {
    console.error('Failed to fetch product returns:', error)
    errorMessage.value =
      error?.response?.data?.detail ||
      t('productReturnsPage.failedLoad')
  } finally {
    loading.value = false
  }
}

async function fetchCustomers() {
  try {
    const { data } = await api.get(ENDPOINTS.CUSTOMERS)
    const raw = Array.isArray(data) ? data : data?.results || []
    customers.value = raw.map((item: any) => ({
      id: item.id,
      name: item.name || item.display_name || item.full_name || `Customer #${item.id}`,
    }))
  } catch (error) {
    console.warn('Failed to load customers:', error)
  }
}

async function fetchProducts() {
  try {
    const { data } = await api.get(ENDPOINTS.PRODUCTS)
    const raw = Array.isArray(data) ? data : data?.results || []
    products.value = raw.map((item: any) => ({
      id: item.id,
      name: item.name,
    }))
  } catch (error) {
    console.warn('Failed to load products:', error)
  }
}

async function saveReturn() {
  if (!validateForm()) return

  submitting.value = true
  errorMessage.value = ''

  try {
    const payload = buildPayload()

    if (modalMode.value === 'create') {
      await api.post(ENDPOINTS.PRODUCT_RETURNS, payload)
    } else if (modalMode.value === 'edit' && editingId.value !== null) {
      await api.put(`${ENDPOINTS.PRODUCT_RETURNS}${editingId.value}/`, payload)
    }

    await fetchReturns()
    closeModal()
  } catch (error: any) {
    console.error('Failed to save product return:', error)
    alert(getApiErrorMessage(error, t('productReturnsPage.failedSave'), { allFields: true }))
  } finally {
    submitting.value = false
  }
}

async function removeReturn(id: number) {
  const ok = window.confirm(t('productReturnsPage.deleteConfirm'))
  if (!ok) return

  submitting.value = true
  try {
    await api.delete(`${ENDPOINTS.PRODUCT_RETURNS}${id}/`)
    productReturns.value = productReturns.value.filter((item) => item.id !== id)
  } catch (error: any) {
    console.error('Failed to delete product return:', error)
    alert(
      error?.response?.data?.detail ||
      t('productReturnsPage.failedDelete')
    )
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  resetForm()
  await Promise.all([fetchReturns(), fetchCustomers(), fetchProducts()])
})
</script>

<style scoped>
.product-returns-page {
  padding: 24px;
  background: var(--surface-subtle);
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.page-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  flex: 1 1 420px;
}

.page-title {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.1;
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
}

.breadcrumb .current {
  color: var(--brand-600);
  font-weight: 600;
}

.sep {
  opacity: 0.6;
}

.add-btn {
  flex-shrink: 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card,
.toolbar-card,
.table-card {
  background: var(--surface);
  border-radius: 20px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
  border: 1px solid var(--stroke-soft);
}

.stat-card {
  padding: 20px;
  min-width: 0;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.stat-value {
  font-size: clamp(24px, 3vw, 28px);
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.1;
  word-break: break-word;
}

.stat-note {
  margin-top: 8px;
  font-size: 13px;
  color: var(--text-tertiary);
  line-height: 1.5;
}

.stat-truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.toolbar-card {
  padding: 18px;
  margin-bottom: 20px;
}

.toolbar-grid {
  display: grid;
  grid-template-columns: minmax(260px, 2fr) minmax(180px, 1fr) minmax(180px, 1fr) auto;
  gap: 12px;
  align-items: center;
}

.toolbar-item {
  min-width: 0;
}

.toolbar-search {
  min-width: 0;
}

.toolbar-reset {
  display: flex;
}

.search-box {
  position: relative;
}

.search-box input {
  width: 100%;
  height: 48px;
  border-radius: 14px;
  border: 1px solid var(--stroke);
  background: var(--surface-subtle);
  padding: 0 16px 0 44px;
  font-size: 14px;
  outline: none;
  transition: 0.2s ease;
}

.search-box input:focus,
.filter-input:focus,
.filter-select:focus,
.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  border-color: var(--brand-600);
  background: var(--surface);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand-600) 12%, transparent);
}

.search-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-tertiary);
  font-size: 15px;
}

.filter-input,
.filter-select {
  width: 100%;
  height: 48px;
  border-radius: 14px;
  border: 1px solid var(--stroke);
  background: var(--surface-subtle);
  padding: 0 14px;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
  transition: 0.2s ease;
}

.table-card {
  padding: 18px;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.table-header h2 {
  margin: 0;
  font-size: 20px;
  color: var(--text-primary);
}

.table-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.table-meta {
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 600;
}

.alert-error {
  margin-bottom: 16px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--surface-subtle);
  border: 1px solid var(--danger-200);
  color: var(--danger-600);
  font-size: 14px;
}

.table-wrapper {
  overflow-x: auto;
}

.return-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1180px;
}

.return-table th,
.return-table td {
  padding: 16px;
  text-align: left;
  border-bottom: 1px solid var(--stroke-soft);
  vertical-align: middle;
}

.return-table th {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
  background: var(--surface-subtle);
  white-space: nowrap;
}

.return-table tbody tr:hover {
  background: var(--surface-subtle);
}

.id-badge {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: 12px;
  font-weight: 600;
}

.item-count-badge {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--success-50);
  color: var(--success-700);
  font-size: 12px;
  font-weight: 600;
}

.order-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.order-code {
  color: var(--brand-600);
  font-weight: 700;
  font-size: 14px;
  line-height: 1.4;
  word-break: break-word;
}

.order-sub {
  font-size: 12px;
  color: var(--text-tertiary);
  line-height: 1.4;
}

.customer-block {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.customer-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--brand-gradient);
  color: var(--text-on-brand);
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.customer-name {
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.4;
  word-break: break-word;
}

.customer-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.note-cell {
  max-width: 240px;
  color: var(--text-body);
  word-break: break-word;
  line-height: 1.5;
}

.row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.text-right {
  text-align: right;
}

.empty-cell {
  text-align: center !important;
  color: var(--text-tertiary);
  padding: 32px !important;
}

.mobile-list {
  display: none;
}

.mobile-card {
  border: 1px solid var(--stroke-soft);
  border-radius: 18px;
  padding: 16px;
  background: var(--surface);
  margin-bottom: 14px;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04);
}

.mobile-card:last-child {
  margin-bottom: 0;
}

.mobile-card-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  margin-bottom: 14px;
}

.mobile-card-head-left {
  min-width: 0;
}

.mobile-customer-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.mobile-time {
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-600);
  background: var(--brand-50);
  border: 1px solid var(--brand-50);
  border-radius: 999px;
  padding: 6px 10px;
  white-space: nowrap;
}

.mobile-info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
  color: var(--text-body);
  min-width: 0;
}

.info-item .label {
  font-size: 12px;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.info-item .value {
  word-break: break-word;
  line-height: 1.5;
}

.info-item.full {
  grid-column: 1 / -1;
}

.mobile-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
}

.mobile-actions .btn {
  width: 100%;
}

.mobile-empty {
  text-align: center;
  color: var(--text-tertiary);
  padding: 24px 0;
}

.btn {
  border: none;
  outline: none;
  cursor: pointer;
  transition: 0.2s ease;
  border-radius: 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--brand-gradient);
  color: var(--text-on-brand);
  height: 48px;
  padding: 0 18px;
  box-shadow: 0 10px 20px color-mix(in srgb, var(--brand-600) 18%, transparent);
}

.btn-primary:hover {
  transform: translateY(-1px);
}

.btn-light {
  background: var(--surface-muted);
  color: var(--text-body);
  height: 48px;
  padding: 0 16px;
}

.btn-outline {
  background: var(--surface);
  color: var(--brand-600);
  border: 1px solid var(--brand-50);
}

.btn-warning {
  background: var(--warning-50);
  color: var(--danger-600);
  border: 1px solid var(--warning-200);
}

.btn-danger {
  background: var(--surface-subtle);
  color: var(--danger-600);
  border: 1px solid var(--danger-200);
}

.btn-sm {
  height: 38px;
  padding: 0 12px;
  font-size: 13px;
  border-radius: 12px;
}

.btn-icon {
  font-size: 18px;
  line-height: 1;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
}

.modal-card {
  width: 100%;
  max-width: 760px;
  background: var(--surface);
  border-radius: 24px;
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.24);
  overflow: hidden;
  max-height: calc(100vh - 40px);
  display: flex;
  flex-direction: column;
}

.modal-lg {
  max-width: 980px;
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid var(--stroke-soft);
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  flex-shrink: 0;
}

.modal-header h3 {
  margin: 0;
  font-size: 22px;
  color: var(--text-primary);
}

.modal-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.5;
}

.modal-close {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: none;
  background: var(--surface-subtle);
  color: var(--text-body);
  font-size: 24px;
  cursor: pointer;
  flex-shrink: 0;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
}

.return-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.form-group.full {
  grid-column: 1 / -1;
}

.form-group label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-body);
}

.form-group label span {
  color: var(--danger-600);
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  background: var(--surface-subtle);
  padding: 12px 14px;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
  transition: 0.2s ease;
  resize: vertical;
}

.quick-link {
  align-self: flex-start;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--brand-600);
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
}

.items-section {
  margin-top: 6px;
  padding: 18px;
  border-radius: 18px;
  border: 1px solid var(--stroke-soft);
  background: var(--surface-subtle);
}

.items-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.items-header h4 {
  margin: 0;
  font-size: 18px;
  color: var(--text-primary);
}

.items-header p {
  margin: 4px 0 0;
  color: var(--text-secondary);
  font-size: 13px;
}

.empty-items {
  padding: 16px;
  text-align: center;
  color: var(--text-tertiary);
  border: 1px dashed var(--stroke);
  border-radius: 14px;
  background: var(--surface);
}

.item-row {
  padding: 14px;
  background: var(--surface);
  border: 1px solid var(--stroke-soft);
  border-radius: 16px;
  margin-bottom: 12px;
}

.item-row:last-child {
  margin-bottom: 0;
}

.item-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 120px;
  gap: 14px;
  align-items: end;
}

.item-remove-wrap {
  justify-content: flex-end;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.modal-btn {
  min-width: 150px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 1200px) {
  .toolbar-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .toolbar-reset .btn {
    width: 100%;
  }

  .form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .item-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1024px) {
  .product-returns-page {
    padding: 20px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .product-returns-page {
    padding: 16px;
  }

  .page-header {
    align-items: stretch;
  }

  .page-title-wrap {
    flex: 1 1 100%;
  }

  .page-title {
    font-size: 26px;
  }

  .page-subtitle {
    font-size: 13px;
  }

  .add-btn {
    width: 100%;
  }

  .desktop-table {
    display: none;
  }

  .mobile-list {
    display: block;
  }

  .toolbar-grid {
    grid-template-columns: 1fr;
  }

  .toolbar-item,
  .toolbar-reset,
  .toolbar-reset .btn {
    width: 100%;
  }

  .table-card,
  .toolbar-card,
  .stat-card {
    border-radius: 18px;
  }

  .table-card {
    padding: 14px;
  }

  .modal-card,
  .modal-lg {
    max-width: 100%;
    border-radius: 20px;
    max-height: calc(100vh - 24px);
  }

  .modal-body,
  .modal-header {
    padding: 18px;
  }

  .modal-footer {
    flex-direction: column;
  }

  .modal-btn {
    width: 100%;
    min-width: 0;
  }

  .mobile-info-grid,
  .item-grid {
    grid-template-columns: 1fr;
  }

  .mobile-actions {
    grid-template-columns: 1fr;
  }

  .mobile-actions .btn {
    height: 40px;
  }
}

@media (max-width: 480px) {
  .product-returns-page {
    padding: 12px;
  }

  .page-title {
    font-size: 22px;
  }

  .breadcrumb {
    font-size: 12px;
    gap: 6px;
  }

  .stat-card {
    padding: 16px;
  }

  .stat-value {
    font-size: 22px;
  }

  .toolbar-card {
    padding: 14px;
  }

  .table-header h2 {
    font-size: 18px;
  }

  .mobile-card {
    padding: 14px;
    border-radius: 16px;
  }

  .customer-avatar {
    width: 36px;
    height: 36px;
    font-size: 11px;
  }

  .mobile-time {
    font-size: 11px;
  }

  .modal-overlay {
    padding: 12px;
  }

  .modal-header h3 {
    font-size: 18px;
  }

  .modal-close {
    width: 36px;
    height: 36px;
    font-size: 22px;
  }
}

.cell-primary {
  color: var(--text-primary) !important;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  display: block;
  white-space: normal;
  word-break: break-word;
}

.value-strong {
  color: var(--text-primary) !important;
  font-weight: 600;
}
</style>

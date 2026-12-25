<template>
  <section class="purchases-page">
    <div class="page-header">
      <div class="page-title-wrap">
        <div>
          <h1 class="page-title">{{ t('purchasesPage.title') }}</h1>
          <p class="page-subtitle">
            {{ t('purchasesPage.subtitle') }}
          </p>
        </div>

        <nav class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span class="sep">/</span>
          <span>{{ t('common.pos') }}</span>
          <span class="sep">/</span>
          <span class="current">{{ t('purchasesPage.title') }}</span>
        </nav>
      </div>

      <button class="btn btn-primary add-btn" @click="openCreateModal">
        <span class="btn-icon">＋</span>
        {{ t('purchasesPage.addPurchase') }}
      </button>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('purchasesPage.visiblePurchases') }}</div>
        <div class="stat-value">{{ filteredPurchases.length }}</div>
        <div class="stat-note">{{ t('purchasesPage.visiblePurchasesNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('purchasesPage.totalAmount') }}</div>
        <div class="stat-value">${{ filteredGrandTotal }}</div>
        <div class="stat-note">{{ t('purchasesPage.totalAmountNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('purchasesPage.totalItems') }}</div>
        <div class="stat-value">{{ filteredItemsCount }}</div>
        <div class="stat-note">{{ t('purchasesPage.totalItemsNote') }}</div>
      </div>
    </div>

    <div class="toolbar-card">
      <div class="toolbar-grid">
        <div class="search-box toolbar-item toolbar-search">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('purchasesPage.searchPlaceholder')"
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
          <select v-model="supplierFilter" class="filter-select">
            <option value="">{{ t('purchasesPage.allSuppliers') }}</option>
            <option
              v-for="supplier in supplierOptions"
              :key="supplier.id"
              :value="String(supplier.id)"
            >
              {{ supplier.name }}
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
          <h2>{{ t('purchasesPage.purchaseList') }}</h2>
          <p>{{ t('purchasesPage.purchasesFound', { count: filteredPurchases.length }) }}</p>
        </div>
      </div>

      <div v-if="loading" class="loading-state">
        {{ t('purchasesPage.loadingPurchases') }}
      </div>

      <div v-else-if="errorMessage" class="error-state">
        {{ errorMessage }}
      </div>

      <div v-else class="table-wrapper desktop-table">
        <table class="purchase-table">
          <thead>
            <tr>
              <th>{{ t('purchasesPage.invoiceId') }}</th>
              <th>{{ t('purchasesPage.supplier') }}</th>
              <th>{{ t('purchasesPage.purchaseDate') }}</th>
              <th>{{ t('common.createdAt') }}</th>
              <th>{{ t('purchasesPage.createdBy') }}</th>
              <th>{{ t('purchasesPage.items') }}</th>
              <th>{{ t('common.total') }}</th>
              <th class="text-right">{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="filteredPurchases.length === 0">
              <td colspan="8" class="empty-cell">
                {{ t('purchasesPage.noPurchasesFound') }}
              </td>
            </tr>

            <tr v-for="purchase in filteredPurchases" :key="purchase.id">
              <td>
                <div class="invoice-block">
                  <span class="invoice-code">{{ purchase.invoice_id || '-' }}</span>
                  <span class="invoice-type">{{ Number(purchase.items_count || purchase.items.length || 0) }} item(s)</span>
                </div>
              </td>

              <td>
                <div class="supplier-block">
                  <div class="supplier-avatar">
                    {{ getInitials(purchase.supplier_name || 'SP') }}
                  </div>
                  <div>
                    <div class="supplier-name">{{ purchase.supplier_name || t('purchasesPage.noSupplier') }}</div>
                    <div class="supplier-sub">{{ t('purchasesPage.purchaseSupplier') }}</div>
                  </div>
                </div>
              </td>

              <td>
                <span class="purchase-date-text">
                  {{ formatDateDisplay(purchase.purchase_date) }}
                </span>
              </td>

              <td>
                <span class="created-at-text">
                  {{ formatDateTime(purchase.created_at) }}
                </span>
              </td>

              <td>
                <span class="created-by-badge">
                  {{ purchase.created_by_name || '-' }}
                </span>
              </td>

              <td>
                <span class="items-badge">
                  {{ Number(purchase.items_count || purchase.items.length || 0) }}
                </span>
              </td>

              <td class="amount-cell">${{ formatMoney(purchase.total_cost) }}</td>

              <td class="text-right">
                <div class="row-actions">
                  <button class="btn btn-sm btn-outline" @click="openViewModal(purchase)">
                    {{ t('common.view') }}
                  </button>
                  <button class="btn btn-sm btn-warning" @click="openEditModal(purchase)">
                    {{ t('common.edit') }}
                  </button>
                  <button
                    class="btn btn-sm btn-danger"
                    :disabled="deletingId === purchase.id"
                    @click="removePurchase(purchase.id)"
                  >
                    {{ deletingId === purchase.id ? t('purchasesPage.deleting') : t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="!loading && !errorMessage" class="mobile-list">
        <div v-if="filteredPurchases.length === 0" class="mobile-empty">
          {{ t('purchasesPage.noPurchasesFound') }}
        </div>

        <div
          v-for="purchase in filteredPurchases"
          :key="purchase.id"
          class="mobile-card"
        >
          <div class="mobile-card-top">
            <div class="mobile-card-head-left">
              <div class="invoice-code">{{ purchase.invoice_id || '-' }}</div>
              <div class="supplier-sub">{{ purchase.supplier_name || t('purchasesPage.noSupplier') }}</div>
            </div>

            <div class="mobile-total">
              ${{ formatMoney(purchase.total_cost) }}
            </div>
          </div>

          <div class="mobile-supplier-row">
            <div class="supplier-avatar">
              {{ getInitials(purchase.supplier_name || 'SP') }}
            </div>
            <div>
              <div class="supplier-name">{{ purchase.supplier_name || t('purchasesPage.noSupplier') }}</div>
              <div class="supplier-sub">{{ t('purchasesPage.purchaseSupplier') }}</div>
            </div>
          </div>

          <div class="mobile-info-grid">
            <div class="info-item">
              <span class="label">{{ t('purchasesPage.purchaseDate') }}</span>
              <span class="value">
                <span class="purchase-date-text">
                  {{ formatDateDisplay(purchase.purchase_date) }}
                </span>
              </span>
            </div>

            <div class="info-item">
              <span class="label">{{ t('purchasesPage.createdBy') }}</span>
              <span class="value">
                <span class="created-by-badge">
                  {{ purchase.created_by_name || '-' }}
                </span>
              </span>
            </div>

            <div class="info-item">
              <span class="label">{{ t('purchasesPage.items') }}</span>
              <span class="value">
                <span class="items-badge">
                  {{ Number(purchase.items_count || purchase.items.length || 0) }}
                </span>
              </span>
            </div>

            <div class="info-item">
              <span class="label">{{ t('common.createdAt') }}</span>
              <span class="value">
                <span class="created-at-text">
                  {{ formatDateTime(purchase.created_at) }}
                </span>
              </span>
            </div>

            <div class="info-item full">
              <span class="label">{{ t('common.note') }}</span>
              <span class="value">{{ purchase.note || '-' }}</span>
            </div>
          </div>

          <div class="mobile-actions">
            <button class="btn btn-sm btn-outline" @click="openViewModal(purchase)">
              {{ t('common.view') }}
            </button>
            <button class="btn btn-sm btn-warning" @click="openEditModal(purchase)">
              {{ t('common.edit') }}
            </button>
            <button
              class="btn btn-sm btn-danger"
              :disabled="deletingId === purchase.id"
              @click="removePurchase(purchase.id)"
            >
              {{ deletingId === purchase.id ? t('purchasesPage.deleting') : t('common.delete') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <transition name="fade">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-card modal-xl">
          <div class="modal-header">
            <div>
              <h3>
                {{
                  modalMode === 'create'
                    ? t('purchasesPage.addPurchaseTitle')
                    : modalMode === 'edit'
                    ? t('purchasesPage.editPurchaseTitle')
                    : t('purchasesPage.purchaseDetailTitle')
                }}
              </h3>
              <p>
                {{
                  modalMode === 'view'
                    ? t('purchasesPage.viewPurchaseInformation')
                    : t('purchasesPage.fillPurchaseForm')
                }}
              </p>
            </div>

            <button class="modal-close" @click="closeModal">×</button>
          </div>

          <div class="modal-body">
            <div class="tabs">
              <button
                type="button"
                :class="['tab-btn', activeTab === 'general' ? 'active' : '']"
                @click="activeTab = 'general'"
              >
                {{ t('purchasesPage.generalTab') }}
              </button>
              <button
                type="button"
                :class="['tab-btn', activeTab === 'items' ? 'active' : '']"
                @click="activeTab = 'items'"
              >
                {{ t('purchasesPage.itemsTab') }}
              </button>
            </div>

            <form class="purchase-form" @submit.prevent="savePurchase">
              <div v-show="activeTab === 'general'" class="form-section">
                <div class="form-grid">
                  <div class="form-group">
                    <label>{{ t('purchasesPage.supplier') }}</label>
                    <select
                      v-model="form.supplier"
                      :disabled="modalMode === 'view' || saving"
                    >
                      <option value="">{{ t('purchasesPage.selectSupplier') }}</option>
                      <option
                        v-for="supplier in supplierOptions"
                        :key="supplier.id"
                        :value="String(supplier.id)"
                      >
                        {{ supplier.name }}
                      </option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label>{{ t('purchasesPage.invoiceId') }}</label>
                    <input
                      v-model="form.invoice_id"
                      type="text"
                      :placeholder="t('purchasesPage.invoiceIdPlaceholder')"
                      :disabled="modalMode === 'view' || saving"
                    />
                  </div>

                  <div class="form-group">
                    <label>{{ t('purchasesPage.purchaseDate') }}</label>
                    <input
                      v-model="form.purchase_date"
                      type="date"
                      :disabled="modalMode === 'view' || saving"
                    />
                  </div>

                  <div class="form-group">
                    <label>{{ t('purchasesPage.createdBy') }}</label>
                    <input
                      :value="selectedPurchase?.created_by_name || '-'"
                      type="text"
                      disabled
                    />
                  </div>

                  <div class="form-group full">
                    <label>{{ t('common.note') }}</label>
                    <textarea
                      v-model="form.note"
                      rows="5"
                      :placeholder="t('purchasesPage.notePlaceholder')"
                      :disabled="modalMode === 'view' || saving"
                    />
                  </div>
                </div>
              </div>

              <div v-show="activeTab === 'items'" class="form-section">
                <div class="items-header">
                  <div>
                    <h4>{{ t('purchasesPage.purchaseItemsTitle') }}</h4>
                    <p>{{ t('purchasesPage.purchaseItemsSubtitle') }}</p>
                  </div>

                  <button
                    v-if="modalMode !== 'view'"
                    type="button"
                    class="btn btn-primary btn-sm add-item-btn"
                    @click="addPurchaseItem"
                  >
                    + {{ t('purchasesPage.addItem') }}
                  </button>
                </div>

                <div class="items-table-wrap desktop-items-table">
                  <table class="items-table">
                    <thead>
                      <tr>
                        <th>{{ t('purchasesPage.productId') }}</th>
                        <th>{{ t('purchasesPage.quantity') }}</th>
                        <th>{{ t('purchasesPage.costPrice') }}</th>
                        <th>{{ t('purchasesPage.expiredDate') }}</th>
                        <th>{{ t('purchasesPage.batchCode') }}</th>
                        <th>{{ t('purchasesPage.itemTotal') }}</th>
                        <th v-if="modalMode !== 'view'" class="text-right">{{ t('common.delete') }}?</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="form.items.length === 0">
                        <td :colspan="modalMode !== 'view' ? 7 : 6" class="empty-cell">
                          {{ t('purchasesPage.noPurchaseItemsYet') }}
                        </td>
                      </tr>

                      <tr v-for="(item, index) in form.items" :key="item.uid">
                        <td>
                          <input
                            v-model="item.product"
                            type="number"
                            min="1"
                            :placeholder="t('purchasesPage.productId')"
                            :disabled="modalMode === 'view' || saving"
                          />
                        </td>
                        <td>
                          <input
                            v-model="item.quantity"
                            type="number"
                            min="1"
                            step="1"
                            :disabled="modalMode === 'view' || saving"
                            @input="recalculateGrandTotal"
                          />
                        </td>
                        <td>
                          <input
                            v-model="item.cost_price"
                            type="number"
                            min="0"
                            step="0.01"
                            :disabled="modalMode === 'view' || saving"
                            @input="recalculateGrandTotal"
                          />
                        </td>
                        <td>
                          <input
                            v-model="item.expired_date"
                            type="date"
                            :disabled="modalMode === 'view' || saving"
                          />
                        </td>
                        <td>
                          <input
                            v-model="item.batch_code"
                            type="text"
                            :placeholder="t('purchasesPage.batchCodePlaceholder')"
                            :disabled="modalMode === 'view' || saving"
                          />
                        </td>
                        <td class="item-total">
                          ${{ formatMoney(itemTotal(item)) }}
                        </td>
                        <td v-if="modalMode !== 'view'" class="text-right">
                          <button
                            type="button"
                            class="icon-delete-btn"
                            @click="removePurchaseItem(index)"
                          >
                            {{ t('purchasesPage.remove') }}
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div class="mobile-items-list">
                  <div v-if="form.items.length === 0" class="mobile-empty">
                    {{ t('purchasesPage.noPurchaseItemsYet') }}
                  </div>

                  <div
                    v-for="(item, index) in form.items"
                    :key="item.uid"
                    class="mobile-item-card"
                  >
                    <div class="mobile-item-grid">
                      <div class="form-group full">
                        <label>{{ t('purchasesPage.productId') }}</label>
                        <input
                          v-model="item.product"
                          type="number"
                          min="1"
                          :placeholder="t('purchasesPage.productId')"
                          :disabled="modalMode === 'view' || saving"
                        />
                      </div>

                      <div class="form-group">
                        <label>{{ t('purchasesPage.quantity') }}</label>
                        <input
                          v-model="item.quantity"
                          type="number"
                          min="1"
                          step="1"
                          :disabled="modalMode === 'view' || saving"
                          @input="recalculateGrandTotal"
                        />
                      </div>

                      <div class="form-group">
                        <label>{{ t('purchasesPage.costPrice') }}</label>
                        <input
                          v-model="item.cost_price"
                          type="number"
                          min="0"
                          step="0.01"
                          :disabled="modalMode === 'view' || saving"
                          @input="recalculateGrandTotal"
                        />
                      </div>

                      <div class="form-group">
                        <label>{{ t('purchasesPage.expiredDate') }}</label>
                        <input
                          v-model="item.expired_date"
                          type="date"
                          :disabled="modalMode === 'view' || saving"
                        />
                      </div>

                      <div class="form-group">
                        <label>{{ t('purchasesPage.batchCode') }}</label>
                        <input
                          v-model="item.batch_code"
                          type="text"
                          :placeholder="t('purchasesPage.batchCodePlaceholder')"
                          :disabled="modalMode === 'view' || saving"
                        />
                      </div>

                      <div class="mobile-item-total">
                        {{ t('purchasesPage.itemTotal') }}:
                        <strong>${{ formatMoney(itemTotal(item)) }}</strong>
                      </div>

                      <div v-if="modalMode !== 'view'" class="mobile-item-actions">
                        <button
                          type="button"
                          class="btn btn-danger btn-sm"
                          @click="removePurchaseItem(index)"
                        >
                          {{ t('purchasesPage.remove') }}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="grand-total-box">
                  <span>{{ t('purchasesPage.grandTotal') }}</span>
                  <strong>${{ formatMoney(form.grand_total) }}</strong>
                </div>
              </div>

              <div v-if="formError" class="form-error">
                {{ formError }}
              </div>

              <div v-if="modalMode !== 'view'" class="modal-footer">
                <button type="button" class="btn btn-light modal-btn" @click="closeModal">
                  {{ t('common.cancel') }}
                </button>
                <button type="submit" class="btn btn-primary modal-btn" :disabled="saving">
                  {{
                    saving
                      ? (modalMode === 'create' ? t('purchasesPage.saving') : t('purchasesPage.updating'))
                      : (modalMode === 'create' ? t('purchasesPage.savePurchase') : t('purchasesPage.updatePurchase'))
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
import { ENDPOINTS } from '@/services/endpoints'
import { normalizeApiList } from '@/utils/apiData'

type SupplierOption = {
  id: number
  name: string
}

type PurchaseApiItem = {
  product?: number | string
  product_id?: number | string
  quantity?: number | string
  cost_price?: number | string
  expired_date?: string
  batch_code?: string
}

type PurchaseItem = {
  uid: string
  product: string
  quantity: string
  cost_price: string
  expired_date: string
  batch_code: string
}

type Purchase = {
  id: number
  invoice_id: string
  supplier_id: number | null
  supplier_name: string
  purchase_date: string
  created_at: string
  items_count: string
  total_cost: string
  note: string
  created_by: number | string | null
  /** Display name of the creator (backend c8ce20b). `created_by` is only the user id. */
  created_by_name?: string | null
  items: PurchaseApiItem[]
}

type ModalMode = 'create' | 'edit' | 'view'
type TabKey = 'general' | 'items'

const { t, locale } = useI18n()

const search = ref('')
const dateFilter = ref('')
const supplierFilter = ref('')
const showModal = ref(false)
const modalMode = ref<ModalMode>('create')
const editingId = ref<number | null>(null)
const activeTab = ref<TabKey>('general')
const loading = ref(false)
const saving = ref(false)
const deletingId = ref<number | null>(null)
const errorMessage = ref('')
const formError = ref('')
const selectedPurchase = ref<Purchase | null>(null)

const purchases = ref<Purchase[]>([])
const supplierOptions = ref<SupplierOption[]>([])

const form = reactive({
  supplier: '',
  invoice_id: '',
  purchase_date: '',
  note: '',
  items: [] as PurchaseItem[],
  grand_total: 0,
})

const filteredPurchases = computed(() => {
  let result = [...purchases.value]
  const q = search.value.trim().toLowerCase()

  if (q) {
    result = result.filter((purchase) => {
      return (
        (purchase.invoice_id || '').toLowerCase().includes(q) ||
        (purchase.supplier_name || '').toLowerCase().includes(q) ||
        (purchase.note || '').toLowerCase().includes(q) ||
        String(purchase.created_by_name || '').toLowerCase().includes(q)
      )
    })
  }

  if (dateFilter.value) {
    result = result.filter((purchase) => purchase.purchase_date === dateFilter.value)
  }

  if (supplierFilter.value) {
    result = result.filter((purchase) => String(purchase.supplier_id || '') === supplierFilter.value)
  }

  return result
})

const filteredGrandTotal = computed(() => {
  // Summed in whole cents so adding two-decimal amounts cannot accumulate
  // float error before it is formatted.
  const cents = filteredPurchases.value.reduce(
    (sum, purchase) => sum + Math.round(Number(purchase.total_cost || 0) * 100),
    0
  )
  return formatMoney(cents / 100)
})

const filteredItemsCount = computed(() => {
  return filteredPurchases.value.reduce(
    (sum, purchase) => sum + Number(purchase.items_count || purchase.items.length || 0),
    0
  )
})

function currentDateLocale() {
  const current = String(locale.value || 'en').toLowerCase()
  if (current === 'id') return 'id-ID'
  if (current === 'tet') return 'pt-PT'
  return 'en-US'
}

function resetForm() {
  form.supplier = ''
  form.invoice_id = ''
  form.purchase_date = ''
  form.note = ''
  form.items = []
  form.grand_total = 0
  formError.value = ''
}

function fillForm(purchase: Purchase) {
  form.supplier = purchase.supplier_id ? String(purchase.supplier_id) : ''
  form.invoice_id = purchase.invoice_id || ''
  form.purchase_date = purchase.purchase_date || ''
  form.note = purchase.note || ''
  form.items = (purchase.items || []).map((item) => ({
    uid: createUid(),
    product: String(item.product_id ?? item.product ?? ''),
    quantity: String(item.quantity ?? '1'),
    cost_price: String(item.cost_price ?? '0.00'),
    expired_date: item.expired_date || '',
    batch_code: item.batch_code || '',
  }))
  recalculateGrandTotal()
}

function openCreateModal() {
  modalMode.value = 'create'
  editingId.value = null
  selectedPurchase.value = null
  activeTab.value = 'general'
  resetForm()
  form.invoice_id = generatePurchaseInvoice()
  form.purchase_date = todayDate()
  form.items = [newPurchaseItem()]
  recalculateGrandTotal()
  showModal.value = true
}

function openEditModal(purchase: Purchase) {
  modalMode.value = 'edit'
  editingId.value = purchase.id
  selectedPurchase.value = purchase
  activeTab.value = 'general'
  resetForm()
  fillForm(purchase)
  showModal.value = true
}

function openViewModal(purchase: Purchase) {
  modalMode.value = 'view'
  editingId.value = purchase.id
  selectedPurchase.value = purchase
  activeTab.value = 'general'
  resetForm()
  fillForm(purchase)
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingId.value = null
  selectedPurchase.value = null
  activeTab.value = 'general'
  resetForm()
}

function resetFilters() {
  search.value = ''
  dateFilter.value = ''
  supplierFilter.value = ''
}

function newPurchaseItem(): PurchaseItem {
  return {
    uid: createUid(),
    product: '',
    quantity: '1',
    cost_price: '0.00',
    expired_date: '',
    batch_code: '',
  }
}

function addPurchaseItem() {
  form.items.push(newPurchaseItem())
  recalculateGrandTotal()
}

function removePurchaseItem(index: number) {
  form.items.splice(index, 1)
  recalculateGrandTotal()
}

function itemTotal(item: PurchaseItem) {
  return (Number(item.quantity) || 0) * (Number(item.cost_price) || 0)
}

function recalculateGrandTotal() {
  form.grand_total = form.items.reduce((sum, item) => sum + itemTotal(item), 0)
}

function validateForm() {
  formError.value = ''

  const validItems = form.items.filter((item) => String(item.product).trim())

  if (!form.purchase_date) {
    formError.value = t('purchasesPage.purchaseDateRequired')
    activeTab.value = 'general'
    return false
  }

  if (validItems.length === 0) {
    formError.value = t('purchasesPage.purchaseItemRequired')
    activeTab.value = 'items'
    return false
  }

  for (const item of validItems) {
    if (!String(item.product).trim()) {
      formError.value = t('purchasesPage.productIdRequiredEachItem')
      activeTab.value = 'items'
      return false
    }
    if (Number(item.quantity) <= 0) {
      formError.value = t('purchasesPage.quantityMustBeGreaterThanZero')
      activeTab.value = 'items'
      return false
    }
    if (Number(item.cost_price) < 0) {
      formError.value = t('purchasesPage.costPriceCannotBeNegative')
      activeTab.value = 'items'
      return false
    }
  }

  return true
}

function buildCreatePayload() {
  const validItems = form.items
    .filter((item) => String(item.product).trim())
    .map((item) => ({
      product: Number(item.product),
      quantity: String(item.quantity || '1'),
      cost_price: String(item.cost_price || '0.00'),
      expired_date: item.expired_date || null,
      batch_code: item.batch_code.trim(),
    }))

  return {
    supplier: form.supplier ? Number(form.supplier) : null,
    invoice_id: form.invoice_id.trim(),
    purchase_date: form.purchase_date || null,
    note: form.note.trim(),
    items: validItems,
  }
}

function buildUpdatePayload() {
  return {
    invoice_id: form.invoice_id.trim(),
    purchase_date: form.purchase_date,
    note: form.note.trim(),
  }
}

async function fetchSuppliers() {
  try {
    const response = await api.get(ENDPOINTS.SUPPLIERS)
    const rows = normalizeApiList(response.data)
    supplierOptions.value = rows.map((row: any) => ({
      id: row.id,
      name: row.name,
    }))
  } catch {
    supplierOptions.value = []
  }
}

async function fetchPurchases() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(ENDPOINTS.PURCHASES)
    purchases.value = normalizeApiList(response.data)
  } catch (error: any) {
    errorMessage.value =
      error?.response?.data?.detail ||
      error?.message ||
      t('purchasesPage.failedLoad')
  } finally {
    loading.value = false
  }
}

async function savePurchase() {
  if (!validateForm()) return

  saving.value = true
  formError.value = ''

  try {
    if (modalMode.value === 'create') {
      const payload = buildCreatePayload()
      await api.post(ENDPOINTS.PURCHASES, payload)
    } else if (modalMode.value === 'edit' && editingId.value !== null) {
      const payload = buildUpdatePayload()
      await api.patch(`${ENDPOINTS.PURCHASES}${editingId.value}/`, payload)
    }

    await fetchPurchases()
    closeModal()
  } catch (error: any) {
    const data = error?.response?.data

    if (data && typeof data === 'object') {
      const firstKey = Object.keys(data)[0]
      if (firstKey) {
        const firstValue = data[firstKey]
        formError.value = Array.isArray(firstValue) ? firstValue[0] : String(firstValue)
      } else {
        formError.value = t('purchasesPage.failedSave')
      }
    } else {
      formError.value = error?.message || t('purchasesPage.failedSave')
    }
  } finally {
    saving.value = false
  }
}

async function removePurchase(id: number) {
  const ok = window.confirm(t('purchasesPage.deleteConfirm'))
  if (!ok) return

  deletingId.value = id

  try {
    await api.delete(`${ENDPOINTS.PURCHASES}${id}/`)
    purchases.value = purchases.value.filter((purchase) => purchase.id !== id)
  } catch (error: any) {
    alert(
      error?.response?.data?.detail ||
      error?.message ||
      t('purchasesPage.failedDelete')
    )
  } finally {
    deletingId.value = null
  }
}

function moneyLocale() {
  // Same mapping as the other finance pages (BankAccounts, BankLedgers), so
  // an amount reads identically wherever it appears.
  const current = String(locale.value || 'en').toLowerCase()
  if (current === 'id' || current === 'tet') return 'id-ID'
  return 'en-US'
}

/**
 * Formats with digit grouping, like every other money column in the app.
 *
 * API amounts arrive as two-decimal strings. Intl.NumberFormat formats a
 * decimal string exactly as given, so they are passed through as strings
 * rather than via Number(): the old `Number(value).toFixed(2)` both dropped
 * the thousands separators ("$9000004.50") and pushed the value through a
 * float first.
 */
function formatMoney(value: unknown) {
  const raw = typeof value === 'number' ? value : String(value ?? '').trim()
  const valid = typeof raw === 'number' ? Number.isFinite(raw) : /^-?\d+(\.\d+)?$/.test(raw)

  return new Intl.NumberFormat(moneyLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format((valid ? raw : 0) as number)
}

function getInitials(name: string) {
  return (name || 'SP')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function createUid() {
  return Math.random().toString(36).slice(2, 11)
}

function todayDate() {
  return new Date().toISOString().slice(0, 10)
}

function formatDateDisplay(date: string) {
  if (!date) return '-'
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return date

  return d.toLocaleDateString(currentDateLocale(), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatDateTime(value: string) {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value

  return d.toLocaleString(currentDateLocale(), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function generatePurchaseInvoice() {
  const maxId =
    purchases.value.length > 0
      ? Math.max(...purchases.value.map((purchase) => purchase.id))
      : 0
  return `PUR-${new Date().getFullYear()}-${String(maxId + 1).padStart(3, '0')}`
}

onMounted(async () => {
  await Promise.all([fetchPurchases(), fetchSuppliers()])
})
</script>

<style scoped>
.purchases-page {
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
.filter-select:focus,
.filter-input:focus,
.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus,
.items-table td input:focus {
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

.filter-select,
.filter-input {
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

.table-wrapper {
  overflow-x: auto;
}

.purchase-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1050px;
}

.purchase-table th,
.purchase-table td {
  padding: 16px;
  text-align: left;
  border-bottom: 1px solid var(--stroke-soft);
  vertical-align: middle;
}

.purchase-table th {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
  background: var(--surface-subtle);
  white-space: nowrap;
}

.purchase-table td {
  color: var(--text-body);
}

.purchase-table tbody tr:hover {
  background: var(--surface-subtle);
}

.invoice-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.invoice-code {
  color: var(--brand-600);
  font-weight: 700;
  font-size: 14px;
  line-height: 1.4;
  word-break: break-word;
}

.invoice-type {
  font-size: 12px;
  color: var(--text-tertiary);
  line-height: 1.4;
}

.supplier-block {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.supplier-avatar {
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

.supplier-name {
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.4;
  word-break: break-word;
}

.supplier-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.purchase-date-text,
.created-at-text {
  color: var(--text-primary);
  font-weight: 600;
  line-height: 1.5;
}

.created-by-badge,
.items-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.created-by-badge {
  background: var(--brand-50);
  color: var(--brand-600);
}

.items-badge {
  background: var(--success-50);
  color: var(--success-600);
}

.amount-cell,
.mobile-total {
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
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

.mobile-supplier-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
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

.loading-state,
.error-state {
  padding: 24px;
  border-radius: 16px;
  margin-top: 10px;
  font-weight: 600;
}

.loading-state {
  background: var(--brand-50);
  color: var(--brand-600);
}

.error-state {
  background: var(--surface-subtle);
  color: var(--danger-600);
}

.form-error {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--surface-subtle);
  color: var(--danger-600);
  font-size: 14px;
  font-weight: 600;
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

.modal-xl {
  max-width: 1180px;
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

.tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--stroke-soft);
  padding-bottom: 14px;
  flex-wrap: wrap;
}

.tab-btn {
  height: 42px;
  padding: 0 18px;
  border-radius: 12px;
  border: 1px solid var(--stroke);
  background: var(--surface);
  color: var(--text-body);
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s ease;
}

.tab-btn.active {
  background: var(--brand-50);
  color: var(--brand-600);
  border-color: var(--brand-200);
}

.purchase-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-section {
  display: block;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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

.items-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.items-header h4 {
  margin: 0;
  font-size: 18px;
  color: var(--text-primary);
}

.items-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.add-item-btn {
  width: auto;
}

.items-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--stroke-soft);
  border-radius: 18px;
}

.items-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 980px;
}

.items-table th,
.items-table td {
  padding: 14px;
  border-bottom: 1px solid var(--stroke-soft);
  vertical-align: middle;
  text-align: left;
}

.items-table th {
  background: var(--surface-subtle);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
}

.items-table td input {
  width: 100%;
  min-width: 120px;
  border: 1px solid var(--stroke);
  border-radius: 12px;
  background: var(--surface-subtle);
  padding: 10px 12px;
  font-size: 14px;
  outline: none;
  color: var(--text-primary);
}

.item-total {
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
}

.icon-delete-btn {
  border: 1px solid var(--danger-200);
  background: var(--surface-subtle);
  color: var(--danger-600);
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
}

.mobile-items-list {
  display: none;
}

.mobile-item-card {
  border: 1px solid var(--stroke-soft);
  border-radius: 18px;
  padding: 16px;
  background: var(--surface);
  margin-bottom: 14px;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04);
}

.mobile-item-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.mobile-item-total {
  grid-column: 1 / -1;
  padding-top: 4px;
  font-size: 15px;
  color: var(--text-body);
}

.mobile-item-actions {
  grid-column: 1 / -1;
}

.mobile-item-actions .btn {
  width: 100%;
}

.grand-total-box {
  margin-top: 16px;
  border-radius: 18px;
  background: var(--brand-25);
  border: 1px solid var(--brand-50);
  padding: 18px 20px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  font-size: 16px;
  color: var(--brand-900);
}

.grand-total-box strong {
  font-size: 24px;
  color: var(--brand-600);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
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
    grid-template-columns: 1fr;
  }
}

@media (max-width: 1024px) {
  .purchases-page {
    padding: 20px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .purchases-page {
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

  .desktop-table,
  .desktop-items-table {
    display: none;
  }

  .mobile-list,
  .mobile-items-list {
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
  .modal-xl {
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
  .mobile-item-grid {
    grid-template-columns: 1fr;
  }

  .mobile-actions {
    grid-template-columns: 1fr;
  }

  .mobile-actions .btn {
    height: 40px;
  }

  .add-item-btn {
    width: 100%;
  }

  .grand-total-box {
    flex-direction: column;
    align-items: flex-start;
  }

  .grand-total-box strong {
    font-size: 22px;
  }
}

@media (max-width: 480px) {
  .purchases-page {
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

  .mobile-card,
  .mobile-item-card {
    padding: 14px;
    border-radius: 16px;
  }

  .supplier-avatar {
    width: 36px;
    height: 36px;
    font-size: 11px;
  }

  .created-by-badge,
  .items-badge {
    font-size: 11px;
    padding: 6px 9px;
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

  .tab-btn {
    width: 100%;
  }
}
</style>

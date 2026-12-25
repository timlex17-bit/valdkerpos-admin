<template>
  <section class="products-page">
    <div class="page-header">
      <div class="page-title-wrap">
        <div>
          <h1 class="page-title">{{ t('productsPage.title') }}</h1>
          <p class="page-subtitle">
            {{ t('productsPage.subtitle') }}
          </p>
        </div>

        <nav class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span class="sep">/</span>
          <span>{{ t('common.pos') }}</span>
          <span class="sep">/</span>
          <span class="current">{{ t('productsPage.title') }}</span>
        </nav>
      </div>

      <div class="header-actions">
        <button class="btn btn-light" @click="fetchAllData" :disabled="loading">
          {{ loading ? t('common.loading') : t('productsPage.refresh') }}
        </button>

        <button class="btn btn-primary add-btn" @click="openCreateModal">
          <span class="btn-icon">＋</span>
          {{ t('productsPage.addProduct') }}
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('productsPage.visibleProducts') }}</div>
        <div class="stat-value">{{ filteredProducts.length }}</div>
        <div class="stat-note">{{ t('productsPage.visibleProductsNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('productsPage.lowStock') }}</div>
        <div class="stat-value">{{ lowStockCount }}</div>
        <div class="stat-note">{{ t('productsPage.lowStockNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('productsPage.inventoryUnits') }}</div>
        <div class="stat-value">{{ totalStockUnits }}</div>
        <div class="stat-note">{{ t('productsPage.inventoryUnitsNote') }}</div>
      </div>
    </div>

    <div v-if="error" class="alert-error">
      {{ error }}
    </div>

    <div class="toolbar-card">
      <div class="toolbar-grid">
        <div class="search-box toolbar-item toolbar-search">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('productsPage.searchPlaceholder')"
          />
        </div>

        <div class="toolbar-item">
          <select v-model="categoryFilter" class="filter-select">
            <option value="">{{ t('productsPage.allCategories') }}</option>
            <option
              v-for="category in categoryOptions"
              :key="category.id"
              :value="String(category.id)"
            >
              {{ category.name }}
            </option>
          </select>
        </div>

        <div class="toolbar-item">
          <select v-model="supplierFilter" class="filter-select">
            <option value="">{{ t('productsPage.allSuppliers') }}</option>
            <option
              v-for="supplier in supplierOptions"
              :key="supplier.id"
              :value="String(supplier.id)"
            >
              {{ supplier.name }}
            </option>
          </select>
        </div>

        <div v-if="showItemTypeColumn" class="toolbar-item">
          <select v-model="itemTypeFilter" class="filter-select">
            <option value="">{{ t('productsPage.allItemTypes') }}</option>
            <option v-for="type in itemTypeOptions" :key="type" :value="type">
              {{ formatItemType(type) }}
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
          <h2>{{ t('productsPage.productList') }}</h2>
          <p>{{ t('productsPage.productsFound', { count: filteredProducts.length }) }}</p>
        </div>
      </div>

      <div class="table-wrapper desktop-table">
        <table class="product-table">
          <thead>
            <tr>
              <th>{{ t('productsPage.id') }}</th>
              <th>{{ t('productsPage.product') }}</th>
              <th>{{ t('productsPage.code') }}</th>
              <th>{{ t('productsPage.sku') }}</th>
              <th v-if="showItemTypeColumn">{{ t('productsPage.itemType') }}</th>
              <th>{{ t('productsPage.category') }}</th>
              <th>{{ t('productsPage.sellPrice') }}</th>
              <th>{{ t('productsPage.supplier') }}</th>
              <th>{{ t('productsPage.stock') }}</th>
              <th>{{ t('productsPage.status') }}</th>
              <th class="text-right">{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="!loading && filteredProducts.length === 0">
              <td :colspan="showItemTypeColumn ? 11 : 10" class="empty-cell">
                {{ t('productsPage.noProductsFound') }}
              </td>
            </tr>

            <tr v-for="product in filteredProducts" :key="product.id">
              <td>
                <span class="id-badge">#{{ product.id }}</span>
              </td>

              <td>
                <div class="product-main">
                  <div class="product-thumb-wrap">
                    <img
                      v-if="product.image_url"
                      :src="product.image_url"
                      :alt="product.name"
                      class="product-thumb"
                    />
                    <div v-else class="product-thumb product-thumb-placeholder">
                      {{ getInitials(product.name) }}
                    </div>
                  </div>

                  <div class="product-text">
                    <div class="product-name">{{ product.name }}</div>
                    <div class="product-sub">
                      {{ product.description || t('productsPage.noDescription') }}
                    </div>
                  </div>
                </div>
              </td>

              <td>{{ product.code }}</td>
              <td>{{ product.sku || '-' }}</td>
              <td v-if="showItemTypeColumn">{{ formatItemType(product.item_type) }}</td>
              <td>{{ product.category_name || '-' }}</td>
              <td class="price-cell">${{ formatMoney(product.sell_price) }}</td>
              <td class="supplier-cell">{{ product.supplier_name || '-' }}</td>
              <td>
                <span :class="['stock-badge', Number(product.stock) < 20 ? 'stock-low' : 'stock-ok']">
                  {{ displayNumber(product.stock) }}
                </span>
              </td>
              <td>
                <span :class="['status-badge', product.is_active ? 'status-active' : 'status-inactive']">
                  {{ product.is_active ? t('productsPage.active') : t('productsPage.inactive') }}
                </span>
              </td>

              <td class="text-right">
                <div class="row-actions">
                  <button class="btn btn-sm btn-outline" @click="openViewModal(product)">
                    {{ t('common.view') }}
                  </button>
                  <button class="btn btn-sm btn-warning" @click="openEditModal(product)">
                    {{ t('common.edit') }}
                  </button>
                  <button class="btn btn-sm btn-danger" @click="removeProduct(product.id)">
                    {{ t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mobile-list">
        <div v-if="!loading && filteredProducts.length === 0" class="mobile-empty">
          {{ t('productsPage.noProductsFound') }}
        </div>

        <div
          v-for="product in filteredProducts"
          :key="product.id"
          class="mobile-card"
        >
          <div class="mobile-card-top">
            <div class="product-main">
              <div class="product-thumb-wrap">
                <img
                  v-if="product.image_url"
                  :src="product.image_url"
                  :alt="product.name"
                  class="product-thumb"
                />
                <div v-else class="product-thumb product-thumb-placeholder">
                  {{ getInitials(product.name) }}
                </div>
              </div>

              <div class="product-text">
                <div class="product-name">{{ product.name }}</div>
                <div class="product-sub">{{ product.code }}</div>
              </div>
            </div>

            <span :class="['status-badge', product.is_active ? 'status-active' : 'status-inactive']">
              {{ product.is_active ? t('productsPage.active') : t('productsPage.inactive') }}
            </span>
          </div>

          <div class="mobile-info-grid">
            <div class="info-item">
              <span class="label">{{ t('productsPage.sku') }}</span>
              <span class="value">{{ product.sku || '-' }}</span>
            </div>
            <div v-if="showItemTypeColumn" class="info-item">
              <span class="label">{{ t('productsPage.type') }}</span>
              <span class="value">{{ formatItemType(product.item_type) }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('productsPage.category') }}</span>
              <span class="value">{{ product.category_name || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('productsPage.supplier') }}</span>
              <span class="value">{{ product.supplier_name || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('productsPage.sellPrice') }}</span>
              <span class="value strong">${{ formatMoney(product.sell_price) }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('productsPage.stock') }}</span>
              <span class="value">{{ displayNumber(product.stock) }}</span>
            </div>
            <div class="info-item full">
              <span class="label">{{ t('productsPage.description') }}</span>
              <span class="value">{{ product.description || '-' }}</span>
            </div>
          </div>

          <div class="mobile-actions">
            <button class="btn btn-sm btn-outline" @click="openViewModal(product)">
              {{ t('common.view') }}
            </button>
            <button class="btn btn-sm btn-warning" @click="openEditModal(product)">
              {{ t('common.edit') }}
            </button>
            <button class="btn btn-sm btn-danger" @click="removeProduct(product.id)">
              {{ t('common.delete') }}
            </button>
          </div>
        </div>
      </div>

      <div v-if="loading" class="loading-box">
        {{ t('productsPage.loadingProducts') }}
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
                    ? t('productsPage.addProductTitle')
                    : modalMode === 'edit'
                      ? t('productsPage.editProductTitle')
                      : t('productsPage.productDetailTitle')
                }}
              </h3>
              <p>
                {{
                  modalMode === 'view'
                    ? t('productsPage.viewProductInformation')
                    : t('productsPage.fillProductForm')
                }}
              </p>
            </div>

            <button class="modal-close" @click="closeModal">×</button>
          </div>

          <div class="modal-body">
            <form class="product-form" @submit.prevent="saveProduct">
              <div class="form-grid">
                <div class="form-group">
                  <label>{{ t('productsPage.name') }} <span>*</span></label>
                  <input
                    v-model="form.name"
                    type="text"
                    :placeholder="t('productsPage.namePlaceholder')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.code') }} <span>*</span></label>
                  <input
                    v-model="form.code"
                    type="text"
                    :placeholder="t('productsPage.codePlaceholder')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.sku') }}</label>
                  <input
                    v-model="form.sku"
                    type="text"
                    :placeholder="t('productsPage.skuPlaceholder')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <!-- A retail shop sells products, and nothing else: the choice
                     is only offered where there is one to make. -->
                <div v-if="showItemTypeField" class="form-group">
                  <label>{{ t('productsPage.itemType') }} <span>*</span></label>
                  <select v-model="form.item_type" :disabled="modalMode === 'view'">
                    <option v-for="type in itemTypeOptions" :key="type" :value="type">
                      {{ formatItemType(type) }}
                    </option>
                  </select>
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.category') }}</label>
                  <select v-model="form.category_id" :disabled="modalMode === 'view'">
                    <option :value="null">{{ t('productsPage.selectCategory') }}</option>
                    <option
                      v-for="category in categoryOptions"
                      :key="category.id"
                      :value="category.id"
                    >
                      {{ category.name }}
                    </option>
                  </select>
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.unit') }}</label>
                  <select v-model="form.unit_id" :disabled="modalMode === 'view'">
                    <option :value="null">{{ t('productsPage.selectUnit') }}</option>
                    <option
                      v-for="unit in unitOptions"
                      :key="unit.id"
                      :value="unit.id"
                    >
                      {{ unit.name }}
                    </option>
                  </select>
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.supplier') }}</label>
                  <select v-model="form.supplier_id" :disabled="modalMode === 'view'">
                    <option :value="null">{{ t('productsPage.selectSupplier') }}</option>
                    <option
                      v-for="supplier in supplierOptions"
                      :key="supplier.id"
                      :value="supplier.id"
                    >
                      {{ supplier.name }}
                    </option>
                  </select>
                </div>

                <div v-if="modalMode === 'create'" class="form-group">
                  <label>{{ t('productsPage.stock') }} <span>*</span></label>
                  <input
                    v-model.number="form.stock"
                    type="number"
                    step="1"
                    min="0"
                  />
                </div>

                <!--
                  After creation stock only moves through stock adjustments,
                  sales and purchases, so it is shown, not edited. An input
                  here would let the user type a new number, press save, see
                  success, and find the stock unchanged.
                -->
                <div v-else class="form-group">
                  <label>{{ t('productsPage.stock') }}</label>
                  <div class="stock-readonly" data-testid="product-stock-readonly">
                    <span class="stock-readonly-value">{{ displayNumber(form.stock) }}</span>
                    <router-link
                      v-if="modalMode === 'edit'"
                      :to="{ name: 'stock-adjustments' }"
                      class="stock-adjust-link"
                      @click="closeModal"
                    >
                      {{ t('productsPage.adjustStock') }}
                    </router-link>
                  </div>
                  <small class="stock-readonly-hint">{{ t('productsPage.stockReadOnlyHint') }}</small>
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.buyPrice') }} <span>*</span></label>
                  <input
                    v-model="form.buy_price"
                    type="number"
                    step="0.01"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.sellPrice') }} <span>*</span></label>
                  <input
                    v-model="form.sell_price"
                    type="number"
                    step="0.01"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('productsPage.weight') }}</label>
                  <input
                    v-model="form.weight"
                    type="number"
                    step="0.01"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <ToggleField
                    v-model="form.track_stock"
                    :label="t('productsPage.trackStock')"
                    :description="t('productsPage.enableStockTracking')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group">
                  <ToggleField
                    v-model="form.is_active"
                    :label="t('productsPage.isActive')"
                    :description="t('productsPage.productIsActive')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <div class="form-group full">
                  <label>{{ t('productsPage.description') }}</label>
                  <textarea
                    v-model="form.description"
                    rows="5"
                    :placeholder="t('productsPage.descriptionPlaceholder')"
                    :disabled="modalMode === 'view'"
                  />
                </div>

                <!--
                  The image is a file upload. It is sent only when a new file
                  is chosen; otherwise the field is left out and the backend
                  keeps the current image. Sending the existing image URL
                  back as text is what made products with an image
                  impossible to save.
                -->
                <div v-if="modalMode !== 'view'" class="form-group full">
                  <label>{{ t('productsPage.image') }}</label>
                  <input
                    ref="imageInput"
                    type="file"
                    accept="image/*"
                    data-testid="product-image-input"
                    @change="onImageSelected"
                  />
                  <small class="stock-readonly-hint">
                    {{
                      form.imageFile
                        ? t('productsPage.newImageSelected', { name: form.imageFile.name })
                        : form.image
                          ? t('productsPage.keepCurrentImage')
                          : t('productsPage.noImageYet')
                    }}
                  </small>
                  <button
                    v-if="form.imageFile"
                    type="button"
                    class="btn btn-light btn-clear-image"
                    @click="clearSelectedImage"
                  >
                    {{ t('productsPage.undoImageChoice') }}
                  </button>
                </div>

                <div class="form-group full" v-if="currentPreviewImage">
                  <label>{{ t('productsPage.preview') }}</label>
                  <div class="image-preview-wrap">
                    <img :src="currentPreviewImage" :alt="t('productsPage.preview')" class="image-preview" />
                  </div>
                </div>
              </div>

              <div v-if="modalMode !== 'view'" class="modal-footer">
                <button type="button" class="btn btn-light modal-btn" @click="closeModal">
                  {{ t('common.cancel') }}
                </button>
                <button type="submit" class="btn btn-primary modal-btn" :disabled="saving">
                  {{
                    saving
                      ? (modalMode === 'create' ? t('productsPage.saving') : t('productsPage.updating'))
                      : (modalMode === 'create' ? t('productsPage.saveProduct') : t('productsPage.updateProduct'))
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
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/services/api'
import { getApiErrorMessage } from '@/utils/apiError'
import { ENDPOINTS } from '@/services/endpoints'
import { toMultipart } from '@/utils/multipart'
import { getStoredBusinessType } from '@/utils/moduleVisibility'
import { itemTypesForBusiness, showsItemTypeChoice } from '@/utils/productItemTypes'
import ToggleField from '@/components/form/ToggleField.vue'

type ModalMode = 'create' | 'edit' | 'view'

type RelatedCategory = {
  id: number
  name: string
  icon?: string
  icon_url?: string
}

type RelatedSupplier = {
  id: number
  name: string
  contact_person?: string
  cell?: string
  email?: string
  address?: string
}

type RelatedUnit = {
  id: number
  name: string
}

type Product = {
  id: number
  name: string
  sku: string
  code: string
  item_type: string
  track_stock: boolean
  description: string
  stock: number
  buy_price: string
  sell_price: string
  weight: string
  is_active: boolean
  image: string
  image_url: string
  shop_id: number | null
  category: RelatedCategory | null
  supplier: RelatedSupplier | null
  unit: RelatedUnit | null
  category_id: number | null
  supplier_id: number | null
  unit_id: number | null
  category_name: string
  supplier_name: string
  unit_name: string
}

type LookupOption = {
  id: number
  name: string
}

const { t } = useI18n()

const search = ref('')
const categoryFilter = ref('')
const supplierFilter = ref('')
const itemTypeFilter = ref('')

/** Which kinds of item this shop can have; see utils/productItemTypes.ts. */
const itemTypeOptions = computed(() => itemTypesForBusiness(getStoredBusinessType()))

/** The column and the filter: pointless when every row says the same word. */
const showItemTypeColumn = computed(() => itemTypeOptions.value.length > 1)

const showItemTypeField = computed(() =>
  showsItemTypeChoice(getStoredBusinessType(), form.item_type)
)

const showModal = ref(false)
const modalMode = ref<ModalMode>('create')
const editingId = ref<number | null>(null)

const loading = ref(false)
const saving = ref(false)
const error = ref('')

const products = ref<Product[]>([])
const categoryOptions = ref<LookupOption[]>([])
const supplierOptions = ref<LookupOption[]>([])
const unitOptions = ref<LookupOption[]>([])

const form = reactive({
  id: 0,
  name: '',
  code: '',
  sku: '',
  item_type: 'product',
  description: '',
  stock: 0,
  track_stock: true,
  buy_price: '0.00',
  sell_price: '0.00',
  weight: '0.00',
  // URL of the image the product already has; display only, never sent.
  image: '',
  // A newly chosen file; the only way an image is ever sent.
  imageFile: null as File | null,
  is_active: true,
  category_id: null as number | null,
  supplier_id: null as number | null,
  unit_id: null as number | null,
})

const imageInput = ref<HTMLInputElement | null>(null)
const selectedImagePreview = ref('')

function releaseSelectedPreview() {
  if (selectedImagePreview.value) URL.revokeObjectURL(selectedImagePreview.value)
  selectedImagePreview.value = ''
}

function onImageSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0] || null
  releaseSelectedPreview()
  form.imageFile = file
  if (file) selectedImagePreview.value = URL.createObjectURL(file)
}

function clearSelectedImage() {
  releaseSelectedPreview()
  form.imageFile = null
  if (imageInput.value) imageInput.value.value = ''
}

onBeforeUnmount(releaseSelectedPreview)

const filteredProducts = computed(() => {
  let result = [...products.value]
  const q = search.value.trim().toLowerCase()

  if (q) {
    result = result.filter((product) => {
      return (
        (product.name || '').toLowerCase().includes(q) ||
        (product.code || '').toLowerCase().includes(q) ||
        (product.sku || '').toLowerCase().includes(q) ||
        (product.supplier_name || '').toLowerCase().includes(q)
      )
    })
  }

  if (categoryFilter.value) {
    result = result.filter((product) => String(product.category_id || '') === categoryFilter.value)
  }

  if (supplierFilter.value) {
    result = result.filter((product) => String(product.supplier_id || '') === supplierFilter.value)
  }

  if (itemTypeFilter.value) {
    result = result.filter((product) => product.item_type === itemTypeFilter.value)
  }

  return result
})

const lowStockCount = computed(() => {
  return filteredProducts.value.filter((product) => Number(product.stock) < 20).length
})

const totalStockUnits = computed(() => {
  return filteredProducts.value.reduce((sum, product) => sum + Number(product.stock || 0), 0)
})

const currentPreviewImage = computed(() => {
  return selectedImagePreview.value || form.image || ''
})

function normalizeLookupRows(payload: any): LookupOption[] {
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.results)
      ? payload.results
      : []

  return rows.map((item: any) => ({
    id: Number(item?.id ?? 0),
    name: item?.name ?? '-',
  }))
}

function normalizeProduct(raw: any): Product {
  const category = raw?.category ?? null
  const supplier = raw?.supplier ?? null
  const unit = raw?.unit ?? null

  return {
    id: Number(raw?.id ?? 0),
    name: raw?.name ?? '',
    sku: raw?.sku ?? '',
    code: raw?.code ?? '',
    item_type: raw?.item_type ?? 'product',
    track_stock: Boolean(raw?.track_stock),
    description: raw?.description ?? '',
    stock: Number(raw?.stock ?? 0),
    buy_price: String(raw?.buy_price ?? '0.00'),
    sell_price: String(raw?.sell_price ?? '0.00'),
    weight: String(raw?.weight ?? '0.00'),
    is_active: Boolean(raw?.is_active),
    image: raw?.image ?? '',
    image_url: raw?.image_url ?? raw?.image ?? '',
    shop_id: raw?.shop_id ?? null,
    category,
    supplier,
    unit,
    category_id: category?.id ?? null,
    supplier_id: supplier?.id ?? null,
    unit_id: unit?.id ?? null,
    category_name: category?.name ?? '',
    supplier_name: supplier?.name ?? '',
    unit_name: unit?.name ?? '',
  }
}

async function fetchProducts() {
  const response = await api.get(ENDPOINTS.PRODUCTS)

  const rows = Array.isArray(response.data)
    ? response.data
    : Array.isArray(response.data?.results)
      ? response.data.results
      : []

  products.value = rows.map(normalizeProduct)
}

async function fetchCategories() {
  try {
    const response = await api.get(ENDPOINTS.CATEGORIES)
    categoryOptions.value = normalizeLookupRows(response.data)
  } catch (err) {
    console.error('Failed to fetch categories:', err)
    categoryOptions.value = []
  }
}

async function fetchSuppliers() {
  try {
    const response = await api.get(ENDPOINTS.SUPPLIERS)
    supplierOptions.value = normalizeLookupRows(response.data)
  } catch (err) {
    console.error('Failed to fetch suppliers:', err)
    supplierOptions.value = []
  }
}

async function fetchUnits() {
  try {
    const response = await api.get(ENDPOINTS.UNITS)
    unitOptions.value = normalizeLookupRows(response.data)
  } catch (err) {
    console.error('Failed to fetch units:', err)
    unitOptions.value = []
  }
}

async function fetchAllData() {
  loading.value = true
  error.value = ''

  try {
    await Promise.all([
      fetchProducts(),
      fetchCategories(),
      fetchSuppliers(),
      fetchUnits(),
    ])
  } catch (err: any) {
    console.error('Failed to load products data:', err)
    error.value =
      err?.response?.data?.detail ||
      t('productsPage.failedLoad')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  form.id = 0
  form.name = ''
  form.code = ''
  form.sku = ''
  form.item_type = 'product'
  form.description = ''
  form.stock = 0
  form.track_stock = true
  form.buy_price = '0.00'
  form.sell_price = '0.00'
  form.weight = '0.00'
  form.image = ''
  clearSelectedImage()
  form.is_active = true
  form.category_id = null
  form.supplier_id = null
  form.unit_id = null
}

function fillForm(product: Product) {
  form.id = product.id
  form.name = product.name
  form.code = product.code
  form.sku = product.sku
  form.item_type = product.item_type || 'product'
  form.description = product.description
  form.stock = Number(product.stock || 0)
  form.track_stock = product.track_stock
  form.buy_price = String(product.buy_price ?? '0.00')
  form.sell_price = String(product.sell_price ?? '0.00')
  form.weight = String(product.weight ?? '0.00')
  form.image = product.image || product.image_url || ''
  form.is_active = product.is_active
  form.category_id = product.category_id
  form.supplier_id = product.supplier_id
  form.unit_id = product.unit_id
}

function openCreateModal() {
  modalMode.value = 'create'
  editingId.value = null
  resetForm()
  showModal.value = true
}

async function openEditModal(product: Product) {
  modalMode.value = 'edit'
  editingId.value = product.id
  fillForm(product)
  showModal.value = true

  try {
    const response = await api.get(`${ENDPOINTS.PRODUCTS}${product.id}/`)
    fillForm(normalizeProduct(response.data))
  } catch (err) {
    console.error('Failed to retrieve product detail:', err)
  }
}

async function openViewModal(product: Product) {
  modalMode.value = 'view'
  editingId.value = product.id
  fillForm(product)
  showModal.value = true

  try {
    const response = await api.get(`${ENDPOINTS.PRODUCTS}${product.id}/`)
    fillForm(normalizeProduct(response.data))
  } catch (err) {
    console.error('Failed to retrieve product detail:', err)
  }
}

function closeModal() {
  showModal.value = false
  editingId.value = null
  resetForm()
}

function validateForm() {
  if (!form.name.trim()) {
    alert(t('productsPage.productNameRequired'))
    return false
  }

  if (!form.code.trim()) {
    alert(t('productsPage.productCodeRequired'))
    return false
  }

  if (modalMode.value === 'create' && Number(form.stock) < 0) {
    alert(t('productsPage.stockCannotBeNegative'))
    return false
  }

  if (Number(form.buy_price) < 0 || Number(form.sell_price) < 0 || Number(form.weight) < 0) {
    alert(t('productsPage.numericCannotBeNegative'))
    return false
  }

  return true
}

function buildPayload() {
  const payload: Record<string, unknown> = {
    name: form.name.trim(),
    sku: form.sku.trim() || null,
    code: form.code.trim(),
    item_type: form.item_type,
    track_stock: form.track_stock,
    description: form.description.trim(),
    buy_price: String(form.buy_price || '0.00'),
    sell_price: String(form.sell_price || '0.00'),
    weight: String(form.weight || '0.00'),
    is_active: form.is_active,
    // No "image" key here: see saveProduct.
    category_id: form.category_id,
    supplier_id: form.supplier_id,
    unit_id: form.unit_id,
  }

  // Opening stock is only honoured when the product is created. On an update
  // the backend ignores it, so sending it would only pretend it was saved.
  if (modalMode.value === 'create') {
    payload.stock = Number(form.stock) || 0
  }

  return payload
}

async function saveProduct() {
  if (!validateForm()) return

  saving.value = true

  try {
    const payload = buildPayload()
    // The image goes only when the user picked a new file, as a real file in
    // a multipart body. Without one the request is JSON with no image key,
    // and the backend leaves the current image untouched.
    const body = form.imageFile ? toMultipart(payload, { image: form.imageFile }) : payload
    const config = form.imageFile ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined

    if (modalMode.value === 'create') {
      await api.post(ENDPOINTS.PRODUCTS, body, config)
    } else if (modalMode.value === 'edit' && editingId.value !== null) {
      await api.put(`${ENDPOINTS.PRODUCTS}${editingId.value}/`, body, config)
    }

    closeModal()
    await fetchAllData()
  } catch (err: any) {
    console.error('Failed to save product:', err)
    alert(getApiErrorMessage(err, t('productsPage.failedSave'), { allFields: true }))
  } finally {
    saving.value = false
  }
}

async function removeProduct(id: number) {
  const ok = window.confirm(t('productsPage.deleteConfirm'))
  if (!ok) return

  try {
    await api.delete(`${ENDPOINTS.PRODUCTS}${id}/`)
    await fetchAllData()
  } catch (err: any) {
    console.error('Failed to delete product:', err)
    alert(
      err?.response?.data?.detail ||
      t('productsPage.failedDelete')
    )
  }
}

function resetFilters() {
  search.value = ''
  categoryFilter.value = ''
  supplierFilter.value = ''
  itemTypeFilter.value = ''
}

function formatMoney(value: string | number) {
  return Number(value || 0).toFixed(2)
}

function displayNumber(value: number | null | undefined) {
  if (value === null || value === undefined) return '-'
  return value
}

function formatItemType(value: string) {
  switch (value) {
    case 'product':
      return t('productsPage.productType')
    case 'menu':
      return t('productsPage.menuType')
    case 'service':
      return t('productsPage.serviceType')
    case 'sparepart':
      return t('productsPage.sparepartType')
    default:
      return value || '-'
  }
}

function getInitials(name: string) {
  return (
    String(name || 'NA')
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'NA'
  )
}

onMounted(() => {
  fetchAllData()
})
</script>

<style scoped>
.products-page {
  padding: 24px;
  background: var(--surface-subtle);
  min-height: 100vh;
}

/* HEADER */

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  background: var(--surface);
  border-radius: 16px;
  padding: 22px;
  border: 1px solid var(--stroke);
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
  font-size: 28px;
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
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-tertiary);
}

.breadcrumb .current {
  color: var(--brand-600);
  font-weight: 600;
}

.sep {
  opacity: 0.6;
}

.header-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

/* BUTTONS */

.btn {
  border-radius: 10px;
  padding: 10px 16px;
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-primary {
  background: var(--brand-600);
  color: var(--text-on-brand);
}

.btn-primary:hover {
  background: var(--brand-600);
}

.btn-light {
  background: var(--surface-subtle);
  color: var(--text-body);
}

.btn-warning {
  background: var(--warning-600);
  color: var(--text-on-brand);
}

.btn-danger {
  background: var(--danger-600);
  color: var(--text-on-brand);
}

.btn-outline {
  background: var(--surface);
  color: var(--brand-600);
  border: 1px solid var(--stroke-strong);
}

.btn-sm {
  height: 38px;
  padding: 0 14px;
  font-size: 13px;
  border-radius: 12px;
}

.btn-icon {
  font-size: 18px;
  line-height: 1;
}

/* STATS */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  background: var(--surface);
  padding: 18px;
  border-radius: 14px;
  border: 1px solid var(--stroke);
}

.stat-label {
  color: var(--text-secondary);
  font-size: 13px;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 26px;
  font-weight: 700;
  color: var(--text-primary);
  margin-top: 6px;
  line-height: 1.1;
}

.stat-note {
  font-size: 12px;
  color: var(--text-tertiary);
  margin-top: 8px;
  line-height: 1.5;
}

/* ALERT */

.alert-error {
  margin-bottom: 20px;
  background: var(--danger-50);
  color: var(--danger-600);
  padding: 14px 16px;
  border-radius: 14px;
  font-weight: 600;
  border: 1px solid var(--danger-200);
}

/* TOOLBAR */

.toolbar-card {
  background: var(--surface);
  border-radius: 16px;
  border: 1px solid var(--stroke);
  padding: 18px;
  margin-bottom: 20px;
}

.toolbar-grid {
  display: grid;
  grid-template-columns:
    minmax(240px, 1.8fr)
    minmax(170px, 1fr)
    minmax(170px, 1fr)
    minmax(170px, 1fr)
    auto;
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
  color: var(--text-primary);
  outline: none;
  transition: 0.2s ease;
}

.search-box input:focus,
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

.filter-select {
  width: 100%;
  height: 48px;
  border-radius: 14px;
  border: 1px solid var(--stroke);
  background: var(--surface);
  padding: 0 14px;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
  transition: 0.2s ease;
}

/* TABLE */

.table-card {
  background: var(--surface);
  border-radius: 16px;
  border: 1px solid var(--stroke);
  overflow: hidden;
}

.table-header {
  padding: 18px;
  border-bottom: 1px solid var(--stroke);
}

.table-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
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

.desktop-table {
  display: block;
}

.product-table {
  width: 100%;
  min-width: 1260px;
  border-collapse: collapse;
}

.product-table th,
.product-table td {
  padding: 16px;
  text-align: left;
  border-bottom: 1px solid var(--stroke);
  vertical-align: middle;
}

.product-table th {
  font-size: 13px;
  color: var(--text-body);
  font-weight: 700;
  background: var(--surface-subtle);
  white-space: nowrap;
}

.product-table td {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
  background: var(--surface);
}

.product-table tbody tr:hover {
  background: var(--surface-subtle);
}

.product-table tbody tr:hover td {
  background: var(--surface-subtle);
}

/* FIX FADED TEXT */

.product-table td:nth-child(3),
.product-table td:nth-child(4),
.product-table td:nth-child(5),
.product-table td:nth-child(6),
.product-table td:nth-child(8) {
  color: var(--text-primary);
  font-weight: 600;
}

/* PRODUCT CELL */

.product-main {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.product-text {
  min-width: 0;
}

.product-thumb-wrap {
  flex-shrink: 0;
}

.product-thumb {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  object-fit: cover;
  background: var(--surface-muted);
  border: 1px solid var(--stroke);
}

.product-thumb-placeholder {
  display: grid;
  place-items: center;
  background: var(--success-600);
  color: var(--text-on-brand);
  font-weight: 600;
  font-size: 13px;
}

.product-name {
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.4;
}

.product-sub {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 3px;
  line-height: 1.45;
}

.price-cell {
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.supplier-cell {
  font-weight: 600;
  color: var(--text-body);
}

.id-badge {
  background: var(--brand-50);
  color: var(--brand-600);
  padding: 4px 10px;
  border-radius: 20px;
  font-weight: 600;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
}

.stock-badge,
.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 60px;
  padding: 5px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.stock-ok {
  background: var(--success-50);
  color: var(--success-700);
}

.stock-low {
  background: var(--danger-50);
  color: var(--danger-700);
}

.status-active {
  background: var(--success-50);
  color: var(--success-700);
}

.status-inactive {
  background: var(--surface-subtle);
  color: var(--text-body);
}

.row-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.text-right {
  text-align: right;
}

.empty-cell {
  text-align: center !important;
  padding: 30px !important;
  color: var(--text-secondary);
  font-weight: 600;
}

.loading-box {
  text-align: center;
  padding: 18px;
  color: var(--text-secondary);
  font-weight: 600;
}

/* MOBILE LIST */

.mobile-list {
  display: none;
}

.mobile-card {
  background: var(--surface);
  border-radius: 14px;
  border: 1px solid var(--stroke);
  padding: 16px;
  margin: 14px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
}

.mobile-card-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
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
  color: var(--text-primary);
}

.info-item .value.strong {
  font-weight: 700;
  color: var(--text-primary);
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

/* MODAL */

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
  max-width: 1080px;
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

.product-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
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

.checkbox-row {
  justify-content: end;
}

.checkbox-wrap {
  min-height: 48px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 2px;
  color: var(--text-body);
  font-size: 14px;
  flex-wrap: wrap;
}

.stock-readonly {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 44px;
  padding: 0 14px;
  border: 1px dashed var(--stroke-strong);
  border-radius: 12px;
  background: var(--surface-subtle);
}

.stock-readonly-value {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.stock-adjust-link {
  margin-left: auto;
  font-weight: 600;
  color: var(--brand-600);
  text-decoration: none;
}

.stock-adjust-link:hover {
  text-decoration: underline;
}

.btn-clear-image {
  margin-top: 8px;
  align-self: flex-start;
}

.stock-readonly-hint {
  display: block;
  margin-top: 6px;
  color: var(--text-secondary);
}

.image-preview-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: flex-start;
}

.image-preview {
  width: 120px;
  height: 120px;
  border-radius: 18px;
  object-fit: cover;
  border: 1px solid var(--stroke);
  background: var(--surface);
}

.modal-footer {
  border-top: 1px solid var(--stroke);
  padding: 16px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}

.modal-btn {
  min-width: 110px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* RESPONSIVE */

@media (max-width: 1300px) {
  .toolbar-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .toolbar-reset .btn {
    width: 100%;
  }
}

@media (max-width: 1024px) {
  .products-page {
    padding: 20px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .checkbox-row {
    justify-content: start;
  }
}

@media (max-width: 768px) {
  .products-page {
    padding: 16px;
  }

  .page-header {
    align-items: stretch;
    padding: 18px;
  }

  .page-title-wrap {
    flex: 1 1 100%;
  }

  .page-title {
    font-size: 24px;
  }

  .page-subtitle {
    font-size: 13px;
  }

  .header-actions {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr;
  }

  .desktop-table {
    display: none;
  }

  .mobile-list {
    display: block;
    padding: 0 0 14px;
  }

  .toolbar-grid,
  .mobile-info-grid {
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

  .mobile-actions {
    grid-template-columns: 1fr;
  }

  .mobile-actions .btn {
    height: 40px;
  }

  .modal-footer {
    flex-direction: column;
  }

  .modal-btn {
    width: 100%;
    min-width: 0;
  }
}

@media (max-width: 480px) {
  .products-page {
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
    margin: 12px;
  }

  .product-thumb {
    width: 42px;
    height: 42px;
    border-radius: 12px;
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
</style>
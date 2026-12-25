<template>
  <section class="suppliers-page">
    <div class="page-header">
      <div class="page-title-wrap">
        <div>
          <h1 class="page-title">{{ t('suppliersPage.title') }}</h1>
          <p class="page-subtitle">
            {{ t('suppliersPage.subtitle') }}
          </p>
        </div>

        <nav class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span class="sep">/</span>
          <span>{{ t('common.pos') }}</span>
          <span class="sep">/</span>
          <span class="current">{{ t('suppliersPage.title') }}</span>
        </nav>
      </div>

      <button class="btn btn-primary" @click="openCreateModal">
        <span class="btn-icon">＋</span>
        {{ t('suppliersPage.addSupplier') }}
      </button>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('suppliersPage.totalSuppliers') }}</div>
        <div class="stat-value">{{ filteredSuppliers.length }}</div>
        <div class="stat-note">{{ t('suppliersPage.totalSuppliersNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('suppliersPage.withContactPerson') }}</div>
        <div class="stat-value">{{ suppliersWithContact }}</div>
        <div class="stat-note">{{ t('suppliersPage.withContactPersonNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('suppliersPage.topVisibleSupplier') }}</div>
        <div class="stat-value stat-truncate">{{ firstSupplierName }}</div>
        <div class="stat-note">{{ t('suppliersPage.topVisibleSupplierNote') }}</div>
      </div>
    </div>

    <div class="toolbar-card">
      <div class="toolbar-row">
        <div class="search-box">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('suppliersPage.searchPlaceholder')"
          />
        </div>

        <button class="btn btn-light" @click="resetFilters">
          {{ t('common.reset') }}
        </button>
      </div>
    </div>

    <div class="table-card">
      <div class="table-header">
        <div>
          <h2>{{ t('suppliersPage.supplierList') }}</h2>
          <p>{{ t('suppliersPage.suppliersFound', { count: filteredSuppliers.length }) }}</p>
        </div>
      </div>

      <div v-if="loading" class="loading-state">
        {{ t('suppliersPage.loadingSuppliers') }}
      </div>

      <div v-else-if="errorMessage" class="error-state">
        {{ errorMessage }}
      </div>

      <div v-else class="table-wrapper desktop-table">
        <table class="supplier-table">
          <thead>
            <tr>
              <th>{{ t('suppliersPage.id') }}</th>
              <th>{{ t('suppliersPage.name') }}</th>
              <th>{{ t('suppliersPage.contactPerson') }}</th>
              <th>{{ t('suppliersPage.cell') }}</th>
              <th>{{ t('suppliersPage.email') }}</th>
              <th>{{ t('suppliersPage.address') }}</th>
              <th class="text-right">{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="filteredSuppliers.length === 0">
              <td colspan="7" class="empty-cell">
                {{ t('suppliersPage.noSuppliersFound') }}
              </td>
            </tr>

            <tr v-for="supplier in filteredSuppliers" :key="supplier.id">
              <td>
                <span class="id-badge">#{{ supplier.id }}</span>
              </td>

              <td>
                <div class="supplier-name-cell">
                  <div class="avatar">
                    {{ getInitials(supplier.name) }}
                  </div>
                  <div>
                    <div class="supplier-name">{{ supplier.name }}</div>
                    <div class="supplier-meta">
                      {{ supplier.email || t('suppliersPage.noEmail') }}
                    </div>
                  </div>
                </div>
              </td>

              <td>
                <span class="contact-text">
                  {{ supplier.contact_person || '-' }}
                </span>
              </td>

              <td>
                <span class="cell-text">
                  {{ supplier.cell || '-' }}
                </span>
              </td>

              <td>
                <span class="email-text">
                  {{ supplier.email || '-' }}
                </span>
              </td>

              <td class="address-cell">
                <span class="address-text">
                  {{ supplier.address || '-' }}
                </span>
              </td>

              <td class="text-right">
                <div class="row-actions">
                  <button class="btn btn-sm btn-outline" @click="openViewModal(supplier)">
                    {{ t('common.view') }}
                  </button>
                  <button class="btn btn-sm btn-warning" @click="openEditModal(supplier)">
                    {{ t('common.edit') }}
                  </button>
                  <button
                    class="btn btn-sm btn-danger"
                    :disabled="deletingId === supplier.id"
                    @click="removeSupplier(supplier.id)"
                  >
                    {{ deletingId === supplier.id ? t('suppliersPage.deleting') : t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="!loading && !errorMessage" class="mobile-list">
        <div v-if="filteredSuppliers.length === 0" class="mobile-empty">
          {{ t('suppliersPage.noSuppliersFound') }}
        </div>

        <div
          v-for="supplier in filteredSuppliers"
          :key="supplier.id"
          class="mobile-card"
        >
          <div class="mobile-card-top">
            <div class="supplier-name-cell">
              <div class="avatar">
                {{ getInitials(supplier.name) }}
              </div>
              <div>
                <div class="supplier-name">{{ supplier.name }}</div>
                <div class="supplier-meta">ID #{{ supplier.id }}</div>
              </div>
            </div>
          </div>

          <div class="mobile-info-grid">
            <div class="info-item">
              <span class="label">{{ t('suppliersPage.contactPerson') }}</span>
              <span class="contact-text">{{ supplier.contact_person || '-' }}</span>
            </div>

            <div class="info-item">
              <span class="label">{{ t('suppliersPage.cell') }}</span>
              <span class="cell-text">{{ supplier.cell || '-' }}</span>
            </div>

            <div class="info-item">
              <span class="label">{{ t('suppliersPage.email') }}</span>
              <span class="email-text">{{ supplier.email || '-' }}</span>
            </div>

            <div class="info-item full">
              <span class="label">{{ t('suppliersPage.address') }}</span>
              <span class="address-text">{{ supplier.address || '-' }}</span>
            </div>
          </div>

          <div class="mobile-actions">
            <button class="btn btn-sm btn-outline" @click="openViewModal(supplier)">
              {{ t('common.view') }}
            </button>
            <button class="btn btn-sm btn-warning" @click="openEditModal(supplier)">
              {{ t('common.edit') }}
            </button>
            <button
              class="btn btn-sm btn-danger"
              :disabled="deletingId === supplier.id"
              @click="removeSupplier(supplier.id)"
            >
              {{ deletingId === supplier.id ? t('suppliersPage.deleting') : t('common.delete') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <transition name="fade">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-card">
          <div class="modal-header">
            <div>
              <h3>
                {{
                  modalMode === 'create'
                    ? t('suppliersPage.addSupplierTitle')
                    : modalMode === 'edit'
                    ? t('suppliersPage.editSupplierTitle')
                    : t('suppliersPage.supplierDetailTitle')
                }}
              </h3>
              <p>
                {{
                  modalMode === 'view'
                    ? t('suppliersPage.viewSupplierInformation')
                    : t('suppliersPage.fillSupplierForm')
                }}
              </p>
            </div>

            <button class="modal-close" @click="closeModal">×</button>
          </div>

          <div class="modal-body">
            <form class="supplier-form" @submit.prevent="saveSupplier">
              <div class="form-grid">
                <div class="form-group">
                  <label>{{ t('suppliersPage.name') }} <span>*</span></label>
                  <input
                    v-model="form.name"
                    type="text"
                    :placeholder="t('suppliersPage.namePlaceholder')"
                    :disabled="modalMode === 'view' || saving"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('suppliersPage.contactPerson') }}</label>
                  <input
                    v-model="form.contact_person"
                    type="text"
                    :placeholder="t('suppliersPage.contactPersonPlaceholder')"
                    :disabled="modalMode === 'view' || saving"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('suppliersPage.cell') }}</label>
                  <input
                    v-model="form.cell"
                    type="text"
                    :placeholder="t('suppliersPage.cellPlaceholder')"
                    :disabled="modalMode === 'view' || saving"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('suppliersPage.email') }}</label>
                  <input
                    v-model="form.email"
                    type="email"
                    :placeholder="t('suppliersPage.emailPlaceholder')"
                    :disabled="modalMode === 'view' || saving"
                  />
                </div>

                <div class="form-group full">
                  <label>{{ t('suppliersPage.address') }}</label>
                  <textarea
                    v-model="form.address"
                    rows="5"
                    :placeholder="t('suppliersPage.addressPlaceholder')"
                    :disabled="modalMode === 'view' || saving"
                  />
                </div>
              </div>

              <div v-if="formError" class="form-error">
                {{ formError }}
              </div>

              <div v-if="modalMode !== 'view'" class="modal-footer">
                <button type="button" class="btn btn-light" @click="closeModal">
                  {{ t('common.cancel') }}
                </button>
                <button type="submit" class="btn btn-primary" :disabled="saving">
                  {{
                    saving
                      ? (modalMode === 'create' ? t('suppliersPage.saving') : t('suppliersPage.updating'))
                      : (modalMode === 'create' ? t('suppliersPage.saveSupplier') : t('suppliersPage.updateSupplier'))
                  }}
                </button>
              </div>

              <div v-else class="modal-footer">
                <button type="button" class="btn btn-primary" @click="closeModal">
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

type Supplier = {
  id: number
  name: string
  contact_person: string
  cell: string
  email: string
  address: string
}

type ModalMode = 'create' | 'edit' | 'view'

const { t } = useI18n()

const search = ref('')
const showModal = ref(false)
const modalMode = ref<ModalMode>('create')
const editingId = ref<number | null>(null)

const suppliers = ref<Supplier[]>([])
const loading = ref(false)
const saving = ref(false)
const deletingId = ref<number | null>(null)
const errorMessage = ref('')
const formError = ref('')

const form = reactive<Supplier>({
  id: 0,
  name: '',
  contact_person: '',
  cell: '',
  email: '',
  address: '',
})

const filteredSuppliers = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return suppliers.value

  return suppliers.value.filter((supplier) => {
    return (
      (supplier.name || '').toLowerCase().includes(q) ||
      (supplier.contact_person || '').toLowerCase().includes(q) ||
      (supplier.cell || '').toLowerCase().includes(q) ||
      (supplier.email || '').toLowerCase().includes(q) ||
      (supplier.address || '').toLowerCase().includes(q)
    )
  })
})

const suppliersWithContact = computed(() => {
  return suppliers.value.filter((s) => (s.contact_person || '').trim().length > 0).length
})

const firstSupplierName = computed(() => {
  return filteredSuppliers.value[0]?.name || '-'
})

function normalizeSupplier(raw: any): Supplier {
  return {
    id: Number(raw?.id ?? 0),
    name: raw?.name ?? '',
    contact_person: raw?.contact_person ?? '',
    cell: raw?.cell ?? '',
    email: raw?.email ?? '',
    address: raw?.address ?? '',
  }
}

function extractRows(data: any) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function resetForm() {
  form.id = 0
  form.name = ''
  form.contact_person = ''
  form.cell = ''
  form.email = ''
  form.address = ''
  formError.value = ''
}

function fillForm(supplier: Supplier) {
  form.id = supplier.id
  form.name = supplier.name || ''
  form.contact_person = supplier.contact_person || ''
  form.cell = supplier.cell || ''
  form.email = supplier.email || ''
  form.address = supplier.address || ''
}

function openCreateModal() {
  modalMode.value = 'create'
  editingId.value = null
  resetForm()
  showModal.value = true
}

function openEditModal(supplier: Supplier) {
  modalMode.value = 'edit'
  editingId.value = supplier.id
  fillForm(supplier)
  showModal.value = true
}

function openViewModal(supplier: Supplier) {
  modalMode.value = 'view'
  editingId.value = supplier.id
  fillForm(supplier)
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingId.value = null
  resetForm()
}

function resetFilters() {
  search.value = ''
}

function getInitials(name: string) {
  return String(name || '')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'SP'
}

function validateForm() {
  formError.value = ''

  if (!form.name.trim()) {
    formError.value = t('suppliersPage.supplierNameRequired')
    return false
  }

  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    formError.value = t('suppliersPage.invalidEmail')
    return false
  }

  return true
}

function buildPayload() {
  return {
    name: form.name.trim(),
    contact_person: form.contact_person.trim(),
    cell: form.cell.trim(),
    email: form.email.trim() || null,
    address: form.address.trim(),
  }
}

async function fetchSuppliers() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(ENDPOINTS.SUPPLIERS)
    const rows = extractRows(response.data)
    suppliers.value = rows.map(normalizeSupplier)
  } catch (error: any) {
    console.error('Failed to fetch suppliers:', error)
    errorMessage.value =
      error?.response?.data?.detail ||
      error?.message ||
      t('suppliersPage.failedLoad')
    suppliers.value = []
  } finally {
    loading.value = false
  }
}

async function saveSupplier() {
  if (!validateForm()) return

  saving.value = true
  formError.value = ''

  try {
    const payload = buildPayload()

    if (modalMode.value === 'create') {
      await api.post(ENDPOINTS.SUPPLIERS, payload, {
        headers: { 'Content-Type': 'application/json' },
      })
    } else if (modalMode.value === 'edit' && editingId.value !== null) {
      await api.patch(`${ENDPOINTS.SUPPLIERS}${editingId.value}/`, payload, {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    await fetchSuppliers()
    closeModal()
  } catch (error: any) {
    const data = error?.response?.data
    if (data && typeof data === 'object') {
      const firstKey = Object.keys(data)[0]
      if (firstKey) {
        const firstValue = data[firstKey]
        formError.value = Array.isArray(firstValue) ? firstValue[0] : String(firstValue)
      } else {
        formError.value = t('suppliersPage.failedSave')
      }
    } else {
      formError.value = error?.message || t('suppliersPage.failedSave')
    }
  } finally {
    saving.value = false
  }
}

async function removeSupplier(id: number) {
  const ok = window.confirm(t('suppliersPage.deleteConfirm'))
  if (!ok) return

  deletingId.value = id

  try {
    await api.delete(`${ENDPOINTS.SUPPLIERS}${id}/`)
    suppliers.value = suppliers.value.filter((s) => s.id !== id)
  } catch (error: any) {
    alert(
      error?.response?.data?.detail ||
      error?.message ||
      t('suppliersPage.failedDelete')
    )
  } finally {
    deletingId.value = null
  }
}

onMounted(() => {
  fetchSuppliers()
})
</script>

<style scoped>
.suppliers-page {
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

.toolbar-row {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.search-box {
  position: relative;
  flex: 1;
  min-width: 260px;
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
  color: var(--text-primary);
}

.search-box input:focus {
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

.table-card {
  padding: 18px;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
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

.supplier-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 980px;
}

.supplier-table th,
.supplier-table td {
  padding: 16px;
  text-align: left;
  border-bottom: 1px solid var(--stroke-soft);
  vertical-align: middle;
}

.supplier-table th {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
  background: var(--surface-subtle);
}

.supplier-table td {
  color: var(--text-body);
}

.supplier-table tbody tr:hover {
  background: var(--surface-subtle);
}

.supplier-name-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--brand-gradient);
  color: var(--text-on-brand);
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.supplier-name {
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.4;
}

.supplier-meta {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.contact-text,
.cell-text,
.email-text,
.address-text {
  color: var(--text-primary);
  font-weight: 600;
  line-height: 1.5;
}

.address-cell {
  max-width: 220px;
  color: var(--text-body);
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
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
  color: var(--text-body);
}

.info-item .label {
  font-size: 12px;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.info-item.full {
  grid-column: 1 / -1;
}

.mobile-actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  flex-wrap: wrap;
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
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid var(--stroke-soft);
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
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
}

.modal-body {
  padding: 24px;
}

.supplier-form {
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
.form-group textarea {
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

.form-group input:focus,
.form-group textarea:focus {
  border-color: var(--brand-600);
  background: var(--surface);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand-600) 12%, transparent);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 1024px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .suppliers-page {
    padding: 16px;
  }

  .page-title {
    font-size: 26px;
  }

  .desktop-table {
    display: none;
  }

  .mobile-list {
    display: block;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .modal-card {
    max-width: 100%;
    border-radius: 20px;
  }

  .modal-body,
  .modal-header {
    padding: 18px;
  }

  .btn-primary,
  .btn-light {
    width: 100%;
  }

  .page-header {
    align-items: stretch;
  }

  .page-header > .btn {
    width: 100%;
  }

  .mobile-actions .btn {
    flex: 1 1 calc(33.333% - 8px);
  }
}
</style>
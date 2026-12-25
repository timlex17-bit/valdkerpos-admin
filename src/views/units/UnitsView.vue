<template>
  <div class="dashboard-page">
    <section class="page-header">
      <div>
        <h1 class="page-title">{{ t('unitsPage.title') }}</h1>
        <p class="page-subtitle">{{ t('unitsPage.subtitle') }}</p>
        <div class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span>/</span>
          <span>{{ t('common.pos') }}</span>
          <span>/</span>
          <span class="active">{{ t('unitsPage.title') }}</span>
        </div>
      </div>

      <button class="add-btn" @click="openAddModal">
        <span>+</span>
        {{ t('unitsPage.addUnit') }}
      </button>
    </section>

    <section class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('unitsPage.visibleUnits') }}</div>
        <div class="stat-value">{{ filteredUnits.length }}</div>
        <div class="stat-note">{{ t('unitsPage.visibleUnitsNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('unitsPage.totalUnits') }}</div>
        <div class="stat-value">{{ units.length }}</div>
        <div class="stat-note">{{ t('unitsPage.totalUnitsNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('unitsPage.searchResult') }}</div>
        <div class="stat-value">{{ filteredUnits.length }}</div>
        <div class="stat-note">{{ t('unitsPage.searchResultNote') }}</div>
      </div>
    </section>

    <section class="toolbar-card">
      <div class="toolbar-grid">
        <div class="search-box">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('unitsPage.searchPlaceholder')"
          />
        </div>

        <button class="reset-btn" @click="resetFilters">{{ t('common.reset') }}</button>
      </div>
    </section>

    <section class="table-card">
      <div class="table-header">
        <div>
          <h2>{{ t('unitsPage.unitList') }}</h2>
          <p>{{ t('unitsPage.unitsFound', { count: filteredUnits.length }) }}</p>
        </div>
      </div>

      <div v-if="loading" class="empty-state">
        <h3>{{ t('unitsPage.loadingTitle') }}</h3>
        <p>{{ t('unitsPage.loadingSubtitle') }}</p>
      </div>

      <div v-else-if="errorMessage" class="empty-state">
        <h3>{{ t('unitsPage.failedLoadTitle') }}</h3>
        <p>{{ errorMessage }}</p>
      </div>

      <div class="table-wrap" v-else-if="filteredUnits.length">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ t('unitsPage.id') }}</th>
              <th>{{ t('unitsPage.unit') }}</th>
              <th>{{ t('unitsPage.display') }}</th>
              <th>{{ t('common.status') }}</th>
              <th>{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="unit in filteredUnits" :key="unit.id">
              <td>
                <div class="ref-cell">
                  <div class="ref-main">UN{{ String(unit.id).padStart(10, '0') }}</div>
                  <div class="ref-sub">{{ t('unitsPage.unit') }}</div>
                </div>
              </td>

              <td>
                <div class="title-main">{{ unit.name }}</div>
              </td>

              <td>
                <div class="unit-avatar">
                  {{ getInitial(unit.name) }}
                </div>
              </td>

              <td>
                <span class="status-badge paid">{{ t('unitsPage.ready') }}</span>
              </td>

              <td>
                <div class="action-buttons">
                  <button class="btn-view" @click="openEditModal(unit)">{{ t('common.view') }}</button>
                  <button class="btn-edit" @click="openEditModal(unit)">{{ t('common.edit') }}</button>
                  <button
                    class="btn-delete"
                    :disabled="deletingId === unit.id"
                    @click="deleteUnit(unit.id)"
                  >
                    {{ deletingId === unit.id ? t('common.loading') : t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <h3>{{ t('unitsPage.noUnitsTitle') }}</h3>
        <p>{{ t('unitsPage.noUnitsSubtitle') }}</p>
      </div>
    </section>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2>{{ isEditMode ? t('unitsPage.editUnitTitle') : t('unitsPage.addUnitTitle') }}</h2>
            <p>{{ t('unitsPage.unitFormSubtitle') }}</p>
          </div>
          <button class="close-btn" @click="closeModal">×</button>
        </div>

        <div class="modal-body">
          <div class="form-grid">
            <div class="form-group form-group-full">
              <label>{{ t('unitsPage.unitName') }}</label>
              <input
                v-model="form.name"
                type="text"
                class="form-input"
                :placeholder="t('unitsPage.unitNamePlaceholder')"
              />
              <small v-if="formError" class="error-text">{{ formError }}</small>
            </div>
          </div>

          <div class="preview-box">
            <div class="preview-label">{{ t('unitsPage.preview') }}</div>
            <div class="preview-avatar">
              {{ getInitial(form.name || 'U') }}
            </div>
            <div class="preview-name">{{ form.name || t('unitsPage.previewName') }}</div>
          </div>

          <div class="modal-actions">
            <button class="secondary-btn" @click="closeModal">{{ t('common.cancel') }}</button>
            <button class="save-btn" :disabled="saving" @click="saveUnit">
              {{ saving ? t('productsPage.saving') : t('common.save') }}
            </button>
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
import { ENDPOINTS } from '@/services/endpoints'
import { normalizeApiList } from '@/utils/apiData'

type Unit = {
  id: number
  name: string
}

const { t } = useI18n()

const units = ref<Unit[]>([])
const search = ref('')
const showModal = ref(false)
const isEditMode = ref(false)
const editingId = ref<number | null>(null)
const loading = ref(false)
const saving = ref(false)
const deletingId = ref<number | null>(null)
const errorMessage = ref('')
const formError = ref('')

const form = reactive({
  name: '',
})

const filteredUnits = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  let results = [...units.value]

  if (keyword) {
    results = results.filter((item) =>
      item.name.toLowerCase().includes(keyword)
    )
  }

  return results.sort((a, b) => b.id - a.id)
})

function resetFilters() {
  search.value = ''
}

function resetForm() {
  form.name = ''
  formError.value = ''
}

function openAddModal() {
  resetForm()
  isEditMode.value = false
  editingId.value = null
  showModal.value = true
}

function openEditModal(unit: Unit) {
  resetForm()
  form.name = unit.name
  isEditMode.value = true
  editingId.value = unit.id
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  formError.value = ''
}

function validateForm() {
  formError.value = ''

  if (!form.name.trim()) {
    formError.value = t('unitsPage.unitNameRequired')
    return false
  }

  return true
}

async function fetchUnits() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(ENDPOINTS.UNITS)
    units.value = normalizeApiList<Unit>(response.data)
  } catch (error: any) {
    errorMessage.value =
      error?.response?.data?.detail ||
      error?.message ||
      t('unitsPage.unableFetch')
  } finally {
    loading.value = false
  }
}

async function saveUnit() {
  if (!validateForm()) return

  saving.value = true
  formError.value = ''

  try {
    const payload = {
      name: form.name.trim().toUpperCase(),
    }

    if (isEditMode.value && editingId.value !== null) {
      await api.patch(`${ENDPOINTS.UNITS}${editingId.value}/`, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
      })
    } else {
      await api.post(ENDPOINTS.UNITS, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
      })
    }

    await fetchUnits()
    closeModal()
    resetForm()
  } catch (error: any) {
    const data = error?.response?.data
    if (data && typeof data === 'object') {
      const firstKey = Object.keys(data)[0]
      if (firstKey) {
        const firstValue = data[firstKey]
        formError.value = Array.isArray(firstValue) ? firstValue[0] : String(firstValue)
      } else {
        formError.value = t('unitsPage.failedSave')
      }
    } else {
      formError.value = error?.message || t('unitsPage.failedSave')
    }
  } finally {
    saving.value = false
  }
}

async function deleteUnit(id: number) {
  if (!window.confirm(t('unitsPage.deleteConfirm'))) return

  deletingId.value = id

  try {
    await api.delete(`${ENDPOINTS.UNITS}${id}/`)
    units.value = units.value.filter((item) => item.id !== id)
  } catch (error: any) {
    alert(
      error?.response?.data?.detail ||
      error?.message ||
      t('unitsPage.failedDelete')
    )
  } finally {
    deletingId.value = null
  }
}

function getInitial(value: string) {
  return value?.trim()?.charAt(0)?.toUpperCase() || 'U'
}

onMounted(() => {
  fetchUnits()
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
}
.breadcrumb .active {
  color: var(--brand-600);
  font-weight: 600;
}
.add-btn {
  border: none;
  background: var(--brand-600);
  color: var(--text-on-brand);
  padding: 14px 22px;
  border-radius: 16px;
  font-weight: 600;
  font-size: 1rem;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  box-shadow: 0 10px 20px color-mix(in srgb, var(--brand-600) 18%, transparent);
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
  grid-template-columns: 1.8fr auto;
  gap: 14px;
  align-items: center;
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
  min-width: 900px;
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
.unit-avatar {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: var(--brand-50);
  border: 1px solid var(--brand-50);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--brand-600);
  font-weight: 700;
  font-size: 1rem;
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
.status-badge.paid {
  background: var(--success-50);
  color: var(--success-600);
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
.btn-delete:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
.empty-state {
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
  width: min(620px, 100%);
  background: var(--surface);
  border-radius: 22px;
  overflow: hidden;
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
  grid-template-columns: 1fr;
  gap: 16px;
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
  height: 46px;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  background: var(--surface-subtle);
  padding: 0 14px;
  outline: none;
  font-size: 0.96rem;
  color: var(--text-body);
  box-sizing: border-box;
}
.preview-box {
  margin-top: 18px;
  border: 1px dashed var(--stroke-strong);
  border-radius: 18px;
  padding: 20px;
  background: var(--surface-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.preview-label {
  font-size: 0.85rem;
  color: var(--text-secondary);
  font-weight: 600;
}
.preview-avatar {
  width: 72px;
  height: 72px;
  border-radius: 22px;
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: 1.7rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.preview-name {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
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
.error-text {
  color: var(--danger-600);
  font-size: 0.88rem;
}
@media (max-width: 1100px) {
  .toolbar-grid,
  .stats-grid {
    grid-template-columns: 1fr;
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
  .add-btn {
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

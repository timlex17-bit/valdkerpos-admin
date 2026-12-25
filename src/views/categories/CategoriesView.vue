<template>
  <div class="dashboard-page">
    <section class="page-header">
      <div>
        <h1 class="page-title">{{ t('categoriesPage.title') }}</h1>
        <p class="page-subtitle">{{ t('categoriesPage.subtitle') }}</p>
        <div class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span>/</span>
          <span>{{ t('common.pos') }}</span>
          <span>/</span>
          <span class="active">{{ t('categoriesPage.title') }}</span>
        </div>
      </div>

      <button class="add-btn" @click="openAddModal">
        <span>+</span>
        {{ t('categoriesPage.addCategory') }}
      </button>
    </section>

    <section class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('categoriesPage.visibleCategories') }}</div>
        <div class="stat-value">{{ filteredCategories.length }}</div>
        <div class="stat-note">{{ t('categoriesPage.visibleCategoriesNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('categoriesPage.withIcon') }}</div>
        <div class="stat-value">{{ categoriesWithIcon }}</div>
        <div class="stat-note">{{ t('categoriesPage.withIconNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('categoriesPage.withoutIcon') }}</div>
        <div class="stat-value">{{ categoriesWithoutIcon }}</div>
        <div class="stat-note">{{ t('categoriesPage.withoutIconNote') }}</div>
      </div>
    </section>

    <section class="toolbar-card">
      <div class="toolbar-grid">
        <div class="search-box">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('categoriesPage.searchPlaceholder')"
          />
        </div>

        <button class="reset-btn" @click="resetFilters">{{ t('common.reset') }}</button>
      </div>
    </section>

    <section class="table-card">
      <div class="table-header">
        <div>
          <h2>{{ t('categoriesPage.categoryList') }}</h2>
          <p>{{ t('categoriesPage.categoriesFound', { count: filteredCategories.length }) }}</p>
        </div>
      </div>

      <div v-if="loading" class="empty-state">
        <h3>{{ t('categoriesPage.loadingTitle') }}</h3>
        <p>{{ t('categoriesPage.loadingSubtitle') }}</p>
      </div>

      <div v-else-if="errorMessage" class="empty-state">
        <h3>{{ t('categoriesPage.failedLoadTitle') }}</h3>
        <p>{{ errorMessage }}</p>
      </div>

      <div class="table-wrap" v-else-if="filteredCategories.length">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ t('categoriesPage.id') }}</th>
              <th>{{ t('categoriesPage.category') }}</th>
              <th>{{ t('categoriesPage.icon') }}</th>
              <th>{{ t('common.status') }}</th>
              <th>{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="item in filteredCategories" :key="item.id">
              <td>
                <div class="ref-cell">
                  <div class="ref-main">CT{{ String(item.id).padStart(10, '0') }}</div>
                  <div class="ref-sub">{{ t('categoriesPage.category') }}</div>
                </div>
              </td>

              <td>
                <div class="category-cell">
                  <div class="category-avatar category-avatar--empty">
                    <span>{{ getInitial(item.name) }}</span>
                  </div>

                  <div>
                    <div class="title-main">{{ item.name }}</div>
                    <div class="sub-text">{{ t('categoriesPage.ownerCategory') }}</div>
                  </div>
                </div>
              </td>
              <td>
                <div v-if="item.icon_url" class="icon-preview">
                  <img :src="item.icon_url" :alt="item.name" />
                </div>
                <span v-else class="muted-text">{{ t('categoriesPage.noIcon') }}</span>
              </td>

              <td>
                <span class="status-badge" :class="item.icon_url ? 'paid' : 'unpaid'">
                  {{ item.icon_url ? t('categoriesPage.ready') : t('categoriesPage.noIcon') }}
                </span>
              </td>

              <td>
                <div class="action-buttons">
                  <button class="btn-view" @click="openEditModal(item)">{{ t('common.view') }}</button>
                  <button class="btn-edit" @click="openEditModal(item)">{{ t('common.edit') }}</button>
                  <button
                    class="btn-delete"
                    :disabled="deletingId === item.id"
                    @click="deleteCategory(item.id)"
                  >
                    {{ deletingId === item.id ? t('common.loading') : t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <h3>{{ t('categoriesPage.noCategoriesTitle') }}</h3>
        <p>{{ t('categoriesPage.noCategoriesSubtitle') }}</p>
      </div>
    </section>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2>{{ isEditMode ? t('categoriesPage.editCategoryTitle') : t('categoriesPage.addCategoryTitle') }}</h2>
            <p>{{ t('categoriesPage.categoryFormSubtitle') }}</p>
          </div>
          <button class="close-btn" @click="closeModal">×</button>
        </div>

        <div class="modal-body">
          <div class="form-grid">
            <div class="form-group form-group-full">
              <label>{{ t('categoriesPage.name') }}</label>
              <input
                v-model="form.name"
                type="text"
                class="form-input"
                :placeholder="t('categoriesPage.namePlaceholder')"
              />
              <small v-if="formError" class="error-text">{{ formError }}</small>
            </div>

            <div class="form-group form-group-full">
              <label>{{ t('categoriesPage.categoryIcon') }}</label>
              <input
                ref="fileInputRef"
                type="file"
                class="form-input file-input"
                accept="image/*"
                @change="handleFileChange"
              />
            </div>

            <div class="form-group form-group-full">
              <label>{{ t('categoriesPage.preview') }}</label>
              <div class="large-preview" :class="{ empty: !form.iconPreview }">
                <img v-if="form.iconPreview" :src="form.iconPreview" :alt="t('categoriesPage.preview')" />
                <div v-else class="large-preview__placeholder">
                  {{ getInitial(form.name || t('categoriesPage.category')) }}
                </div>
              </div>
            </div>
          </div>

          <div class="modal-actions">
            <button class="secondary-btn" @click="closeModal">{{ t('common.cancel') }}</button>
            <button class="save-btn" :disabled="saving" @click="saveCategory">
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

type Category = {
  id: number
  name: string
  icon: string | null
  icon_url: string | null
}

const { t } = useI18n()

const categories = ref<Category[]>([])
const search = ref('')
const showModal = ref(false)
const isEditMode = ref(false)
const editingId = ref<number | null>(null)
const loading = ref(false)
const saving = ref(false)
const deletingId = ref<number | null>(null)
const errorMessage = ref('')
const formError = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)

const form = reactive({
  name: '',
  iconFile: null as File | null,
  iconPreview: '',
  existingIconUrl: '',
})

const filteredCategories = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  if (!keyword) return categories.value
  return categories.value.filter((item) => item.name.toLowerCase().includes(keyword))
})

const categoriesWithIcon = computed(() =>
  categories.value.filter((item) => !!item.icon_url).length
)

const categoriesWithoutIcon = computed(() =>
  categories.value.filter((item) => !item.icon_url).length
)

function resetFilters() {
  search.value = ''
}

function resetForm() {
  form.name = ''
  form.iconFile = null
  form.iconPreview = ''
  form.existingIconUrl = ''
  formError.value = ''
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

function openAddModal() {
  resetForm()
  isEditMode.value = false
  editingId.value = null
  showModal.value = true
}

function openEditModal(item: Category) {
  resetForm()
  form.name = item.name
  form.iconPreview = item.icon_url || ''
  form.existingIconUrl = item.icon_url || ''
  form.iconFile = null
  isEditMode.value = true
  editingId.value = item.id
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  formError.value = ''
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0] || null
  form.iconFile = file

  if (file) {
    form.iconPreview = URL.createObjectURL(file)
  } else {
    form.iconPreview = form.existingIconUrl || ''
  }
}

function validateForm() {
  formError.value = ''
  if (!form.name.trim()) {
    formError.value = t('categoriesPage.nameRequired')
    return false
  }
  return true
}

async function fetchCategories() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(ENDPOINTS.CATEGORIES)
    categories.value = normalizeApiList<Category>(response.data)
  } catch (error: any) {
    errorMessage.value =
      error?.response?.data?.detail ||
      error?.message ||
      t('categoriesPage.unableFetch')
  } finally {
    loading.value = false
  }
}

function buildFormData() {
  const fd = new FormData()
  fd.append('name', form.name.trim())

  if (form.iconFile) {
    fd.append('icon', form.iconFile)
  }

  return fd
}

async function saveCategory() {
  if (!validateForm()) return

  saving.value = true
  formError.value = ''

  try {
    const fd = buildFormData()

    if (isEditMode.value && editingId.value !== null) {
      await api.patch(`${ENDPOINTS.CATEGORIES}${editingId.value}/`, fd, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
    } else {
      await api.post(ENDPOINTS.CATEGORIES, fd, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
    }

    await fetchCategories()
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
        formError.value = t('categoriesPage.failedSave')
      }
    } else {
      formError.value = error?.message || t('categoriesPage.failedSave')
    }
  } finally {
    saving.value = false
  }
}

async function deleteCategory(id: number) {
  if (!window.confirm(t('categoriesPage.deleteConfirm'))) return

  deletingId.value = id

  try {
    await api.delete(`${ENDPOINTS.CATEGORIES}${id}/`)
    categories.value = categories.value.filter((item) => item.id !== id)
  } catch (error: any) {
    alert(
      error?.response?.data?.detail ||
      error?.message ||
      t('categoriesPage.failedDelete')
    )
  } finally {
    deletingId.value = null
  }
}

function getInitial(value: string) {
  return value?.trim()?.charAt(0)?.toUpperCase() || 'C'
}

onMounted(() => {
  fetchCategories()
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
  min-width: 980px;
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
.category-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}
.category-avatar {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  overflow: hidden;
  background: var(--brand-50);
  border: 1px solid var(--brand-50);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--brand-600);
  font-weight: 700;
  font-size: 1rem;
  flex-shrink: 0;
}
.category-avatar--empty {
  background: var(--brand-25);
}
.category-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.title-main {
  font-weight: 600;
  color: var(--text-primary);
}
.sub-text,
.muted-text {
  color: var(--text-secondary);
  font-size: 0.9rem;
}
.icon-preview {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--stroke);
  background: var(--surface-subtle);
}
.icon-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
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
.status-badge.unpaid {
  background: var(--warning-200);
  color: var(--warning-600);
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
  width: min(760px, 100%);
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
.file-input {
  padding-top: 12px;
  padding-bottom: 12px;
}
.large-preview {
  width: 140px;
  height: 140px;
  border-radius: 24px;
  overflow: hidden;
  border: 1px dashed var(--stroke-strong);
  background: var(--surface-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
}
.large-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.large-preview.empty {
  background: var(--brand-25);
}
.large-preview__placeholder {
  width: 64px;
  height: 64px;
  border-radius: 20px;
  background: var(--brand-50);
  color: var(--brand-600);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  font-weight: 700;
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

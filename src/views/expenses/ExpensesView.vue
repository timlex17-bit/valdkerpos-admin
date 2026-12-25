<template>
  <div class="dashboard-page">
    <section class="page-header">
      <div>
        <h1 class="page-title">{{ t('expensePage.title') }}</h1>
        <p class="page-subtitle">{{ t('expensePage.subtitle') }}</p>

        <div class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span>/</span>
          <span>{{ t('common.pos') }}</span>
          <span>/</span>
          <span class="active">{{ t('expensePage.title') }}</span>
        </div>
      </div>

      <button class="add-btn" @click="openAddModal">
        <span>+</span>
        {{ t('expensePage.addExpense') }}
      </button>
    </section>

    <section class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('expensePage.visibleExpenses') }}</div>
        <div class="stat-value">{{ filteredExpenses.length }}</div>
        <div class="stat-note">{{ t('expensePage.visibleExpensesNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('expensePage.totalAmount') }}</div>
        <div class="stat-value">{{ formatCurrency(totalAmount) }}</div>
        <div class="stat-note">{{ t('expensePage.totalAmountNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('expensePage.thisMonth') }}</div>
        <div class="stat-value">{{ currentMonthCount }}</div>
        <div class="stat-note">{{ t('expensePage.thisMonthNote') }}</div>
      </div>
    </section>

    <section class="toolbar-card">
      <div class="toolbar-grid toolbar-grid-3">
        <div class="search-box">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('expensePage.searchPlaceholder')"
          />
        </div>

        <input v-model="dateFilter" type="date" class="filter-select" />

        <button class="reset-btn" @click="resetFilters">
          {{ t('common.reset') }}
        </button>
      </div>
    </section>

    <section class="table-card">
      <div class="table-header">
        <div>
          <h2>{{ t('expensePage.expenseList') }}</h2>
          <p>{{ t('expensePage.expensesFound', { count: filteredExpenses.length }) }}</p>
        </div>
      </div>

      <div v-if="loading" class="empty-state">
        <h3>{{ t('expensePage.loadingTitle') }}</h3>
        <p>{{ t('expensePage.loadingSubtitle') }}</p>
      </div>

      <div v-else-if="errorMessage" class="empty-state">
        <h3>{{ t('expensePage.failedTitle') }}</h3>
        <p>{{ errorMessage }}</p>
      </div>

      <div class="table-wrap" v-else-if="filteredExpenses.length">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>{{ t('common.name') }}</th>
              <th>{{ t('common.note') }}</th>
              <th>{{ t('common.amount') }}</th>
              <th>{{ t('common.date') }}</th>
              <th>{{ t('common.time') }}</th>
              <th>{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="expense in filteredExpenses" :key="expense.id">
              <td>
                <div class="ref-cell">
                  <div class="ref-main">EX{{ String(expense.id).padStart(10, '0') }}</div>
                  <div class="ref-sub">{{ t('expensePage.expenseRef') }}</div>
                </div>
              </td>

              <td>
                <div class="title-main">{{ expense.name }}</div>
              </td>

              <td>
                <div class="note-text">
                  {{ expense.note || '-' }}
                </div>
              </td>

              <td>
                <span class="amount-text">{{ formatCurrency(expense.amount) }}</span>
              </td>

              <td>{{ formatDate(expense.date) }}</td>
              <td>{{ formatTime(expense.time) }}</td>

              <td>
                <div class="action-buttons">
                  <button class="btn-view" @click="openEditModal(expense)">
                    {{ t('common.view') }}
                  </button>
                  <button class="btn-edit" @click="openEditModal(expense)">
                    {{ t('common.edit') }}
                  </button>
                  <button
                    class="btn-delete"
                    :disabled="deletingId === expense.id"
                    @click="deleteExpense(expense.id)"
                  >
                    {{ deletingId === expense.id ? t('common.deleting') : t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <h3>{{ t('expensePage.emptyTitle') }}</h3>
        <p>{{ t('expensePage.emptySubtitle') }}</p>
      </div>
    </section>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-card modal-card-wide">
        <div class="modal-header">
          <div>
            <h2>{{ isEditMode ? t('expensePage.editExpense') : t('expensePage.addExpense') }}</h2>
            <p>{{ t('expensePage.formSubtitle') }}</p>
          </div>

          <button class="close-btn" @click="closeModal">×</button>
        </div>

        <div class="modal-body">
          <div class="modal-layout">
            <div class="form-panel">
              <div class="form-grid two-col">
                <div class="form-group">
                  <label>{{ t('common.name') }}</label>
                  <input
                    v-model="form.name"
                    type="text"
                    class="form-input"
                    :placeholder="t('expensePage.namePlaceholder')"
                    :disabled="saving"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('common.amount') }}</label>
                  <input
                    v-model="form.amount"
                    type="number"
                    step="0.01"
                    min="0"
                    class="form-input"
                    :placeholder="t('expensePage.amountPlaceholder')"
                    :disabled="saving"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('common.date') }}</label>
                  <input
                    v-model="form.date"
                    type="date"
                    class="form-input"
                    :disabled="saving"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('common.time') }}</label>
                  <input
                    v-model="form.time"
                    type="time"
                    step="1"
                    class="form-input"
                    :disabled="saving"
                  />
                </div>

                <div class="form-group form-group-full">
                  <label>{{ t('common.note') }}</label>
                  <textarea
                    v-model="form.note"
                    class="form-input textarea"
                    rows="5"
                    :placeholder="t('expensePage.notePlaceholder')"
                    :disabled="saving"
                  ></textarea>
                </div>
              </div>

              <div v-if="formError" class="form-error">
                {{ formError }}
              </div>
            </div>

            <div class="side-actions">
              <button class="save-btn" :disabled="saving" @click="saveExpense">
                {{ saving ? t('common.saving') : t('common.save') }}
              </button>
              <button class="info-btn" :disabled="saving" @click="saveAndAddAnother">
                {{ t('common.saveAndAddAnother') }}
              </button>
              <button class="info-btn" :disabled="saving" @click="saveAndContinueEditing">
                {{ t('common.saveAndContinueEditing') }}
              </button>
              <button class="secondary-btn full-width" :disabled="saving" @click="closeModal">
                {{ t('common.cancel') }}
              </button>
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

type Expense = {
  id: number
  name: string
  note: string
  amount: string
  date: string
  time: string
}

const { t, locale } = useI18n()

const expenses = ref<Expense[]>([])
const search = ref('')
const dateFilter = ref('')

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
  note: '',
  amount: '0.00',
  date: '',
  time: '',
})

const filteredExpenses = computed(() => {
  let results = [...expenses.value]
  const keyword = search.value.trim().toLowerCase()

  if (keyword) {
    results = results.filter((item) =>
      (item.name || '').toLowerCase().includes(keyword) ||
      (item.note || '').toLowerCase().includes(keyword)
    )
  }

  if (dateFilter.value) {
    results = results.filter((item) => item.date === dateFilter.value)
  }

  return results.sort((a, b) => b.id - a.id)
})

const totalAmount = computed(() =>
  filteredExpenses.value.reduce((sum, item) => sum + Number(item.amount || 0), 0)
)

const currentMonthCount = computed(() => {
  const now = new Date()
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return expenses.value.filter((item) => (item.date || '').startsWith(ym)).length
})

function extractRows(data: any) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function normalizeExpense(raw: any): Expense {
  return {
    id: Number(raw?.id ?? 0),
    name: raw?.name ?? '',
    note: raw?.note ?? '',
    amount: String(raw?.amount ?? '0.00'),
    date: raw?.date ?? '',
    time: raw?.time ?? '',
  }
}

function resetFilters() {
  search.value = ''
  dateFilter.value = ''
}

function getNowDate() {
  return new Date().toISOString().slice(0, 10)
}

function getNowTime() {
  return new Date().toTimeString().slice(0, 8)
}

function resetForm() {
  form.name = ''
  form.note = ''
  form.amount = '0.00'
  form.date = getNowDate()
  form.time = getNowTime()
  formError.value = ''
}

function openAddModal() {
  resetForm()
  isEditMode.value = false
  editingId.value = null
  showModal.value = true
}

function openEditModal(expense: Expense) {
  form.name = expense.name || ''
  form.note = expense.note || ''
  form.amount = String(expense.amount || '0.00')
  form.date = expense.date || getNowDate()
  form.time = normalizeTime(expense.time || getNowTime())

  isEditMode.value = true
  editingId.value = expense.id
  formError.value = ''
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  formError.value = ''
}

function normalizeTime(value: string) {
  if (!value) return getNowTime()
  return value.length === 5 ? `${value}:00` : value
}

function validateForm() {
  formError.value = ''

  if (!form.name.trim()) {
    formError.value = t('expensePage.validation.nameRequired')
    return false
  }

  if (Number(form.amount) <= 0) {
    formError.value = t('expensePage.validation.amountGreaterThanZero')
    return false
  }

  if (!form.date) {
    formError.value = t('expensePage.validation.dateRequired')
    return false
  }

  if (!form.time) {
    formError.value = t('expensePage.validation.timeRequired')
    return false
  }

  return true
}

function buildPayload() {
  return {
    name: form.name.trim(),
    note: form.note.trim(),
    amount: Number(form.amount).toFixed(2),
    date: form.date,
    time: normalizeTime(form.time),
  }
}

async function fetchExpenses() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(ENDPOINTS.EXPENSES)
    const rows = extractRows(response.data)
    expenses.value = rows.map(normalizeExpense)
  } catch (error: any) {
    console.error('Failed to fetch expenses:', error)
    errorMessage.value = getApiErrorMessage(error, t('expensePage.messages.loadFailed'))
    expenses.value = []
  } finally {
    loading.value = false
  }
}

async function saveExpense() {
  if (!validateForm()) return

  saving.value = true
  formError.value = ''

  try {
    const payload = buildPayload()

    if (isEditMode.value && editingId.value !== null) {
      await api.patch(`${ENDPOINTS.EXPENSES}${editingId.value}/`, payload, {
        headers: { 'Content-Type': 'application/json' },
      })
    } else {
      await api.post(ENDPOINTS.EXPENSES, payload, {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    await fetchExpenses()
    closeModal()
    resetForm()
  } catch (error: any) {
    formError.value = getApiErrorMessage(error, t('expensePage.messages.saveFailed'))
  } finally {
    saving.value = false
  }
}

async function saveAndAddAnother() {
  if (!validateForm()) return

  saving.value = true
  formError.value = ''

  try {
    const payload = buildPayload()

    await api.post(ENDPOINTS.EXPENSES, payload, {
      headers: { 'Content-Type': 'application/json' },
    })

    await fetchExpenses()
    resetForm()
  } catch (error: any) {
    formError.value = getApiErrorMessage(error, t('expensePage.messages.saveFailed'))
  } finally {
    saving.value = false
  }
}

async function saveAndContinueEditing() {
  if (!validateForm()) return

  saving.value = true
  formError.value = ''

  try {
    const payload = buildPayload()

    if (isEditMode.value && editingId.value !== null) {
      await api.patch(`${ENDPOINTS.EXPENSES}${editingId.value}/`, payload, {
        headers: { 'Content-Type': 'application/json' },
      })
    } else {
      const response = await api.post(ENDPOINTS.EXPENSES, payload, {
        headers: { 'Content-Type': 'application/json' },
      })
      editingId.value = response?.data?.id ?? null
      isEditMode.value = true
    }

    await fetchExpenses()
  } catch (error: any) {
    formError.value = getApiErrorMessage(error, t('expensePage.messages.saveFailed'))
  } finally {
    saving.value = false
  }
}

async function deleteExpense(id: number) {
  if (!window.confirm(t('expensePage.messages.confirmDelete'))) return

  deletingId.value = id

  try {
    await api.delete(`${ENDPOINTS.EXPENSES}${id}/`)
    expenses.value = expenses.value.filter((item) => item.id !== id)
  } catch (error: any) {
    alert(getApiErrorMessage(error, t('expensePage.messages.deleteFailed')))
  } finally {
    deletingId.value = null
  }
}

function getIntlLocale() {
  if (locale.value === 'id') return 'id-ID'
  if (locale.value === 'tet') return 'id-ID'
  return 'en-US'
}

function formatCurrency(value: string | number) {
  return new Intl.NumberFormat(getIntlLocale(), {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))
}

function formatDate(value: string) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat(getIntlLocale(), {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function formatTime(value: string) {
  if (!value) return '-'
  const parts = value.split(':')
  const hour = Number(parts[0] || 0)
  const minute = Number(parts[1] || 0)
  const second = Number(parts[2] || 0)

  const date = new Date()
  date.setHours(hour, minute, second)

  return new Intl.DateTimeFormat(getIntlLocale(), {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

onMounted(() => {
  fetchExpenses()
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
  margin: 10px 0 12px;
  color: var(--text-secondary);
  font-size: 1rem;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--text-secondary);
  font-size: 0.98rem;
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
  gap: 14px;
  align-items: center;
}

.toolbar-grid-3 {
  grid-template-columns: 1.8fr 1fr auto;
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
  min-width: 1000px;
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

.note-text {
  color: var(--text-secondary);
  line-height: 1.5;
}

.amount-text {
  font-weight: 700;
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

.form-error {
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--surface-subtle);
  color: var(--danger-600);
  font-size: 14px;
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
  width: min(1100px, 100%);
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

.modal-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 18px;
  align-items: start;
}

.form-panel {
  background: var(--surface);
  border: 1px solid var(--stroke-soft);
  border-radius: 20px;
  padding: 20px;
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

.textarea {
  min-height: 140px;
  resize: vertical;
}

.side-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.secondary-btn,
.save-btn,
.info-btn {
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

.info-btn {
  background: var(--info-600);
  color: var(--text-on-brand);
}

.full-width {
  width: 100%;
}

@media (max-width: 1100px) {
  .toolbar-grid-3,
  .stats-grid,
  .two-col,
  .modal-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .dashboard-page {
    padding: 16px;
  }

  .page-title {
    font-size: 32px;
    line-height: 1.15;
  }

  .page-header {
    flex-direction: column;
    align-items: stretch;
  }

  .add-btn {
    width: 100%;
    justify-content: center;
  }
}
</style>
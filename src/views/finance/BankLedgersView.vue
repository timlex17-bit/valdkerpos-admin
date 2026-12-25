<template>
  <div class="page">
    <section class="hero-card">
      <div class="hero-left">
        <div class="hero-badge">{{ t('bankLedgersPage.heroBadge') }}</div>
        <h1 class="page-title">{{ t('bankLedgersPage.title') }}</h1>
        <p class="page-subtitle">
          {{ t('bankLedgersPage.subtitle') }}
        </p>
      </div>

      <div class="hero-actions">
        <button class="secondary-btn" @click="fetchLedgers" :disabled="loading">
          {{ loading ? t('common.refreshing') : t('common.refresh') }}
        </button>
      </div>
    </section>

    <section class="stats-grid">
      <article class="stat-card">
        <p class="stat-label">{{ t('bankLedgersPage.totalEntries') }}</p>
        <h3 class="stat-value">{{ totalEntries }}</h3>
        <p class="stat-note">{{ t('bankLedgersPage.totalEntriesNote') }}</p>
      </article>

      <article class="stat-card">
        <p class="stat-label">{{ t('bankLedgersPage.totalIn') }}</p>
        <h3 class="stat-value money-in">{{ formatCurrency(totalIn) }}</h3>
        <p class="stat-note">{{ t('bankLedgersPage.totalInNote') }}</p>
      </article>

      <article class="stat-card">
        <p class="stat-label">{{ t('bankLedgersPage.totalOut') }}</p>
        <h3 class="stat-value money-out">{{ formatCurrency(totalOut) }}</h3>
        <p class="stat-note">{{ t('bankLedgersPage.totalOutNote') }}</p>
      </article>

      <article class="stat-card">
        <p class="stat-label">{{ t('bankLedgersPage.netFlow') }}</p>
        <h3 class="stat-value">{{ formatCurrency(netFlow) }}</h3>
        <p class="stat-note">{{ t('bankLedgersPage.netFlowNote') }}</p>
      </article>
    </section>

    <section class="toolbar-card">
      <div class="toolbar-left">
        <div class="search-wrap">
          <input
            v-model="search"
            type="text"
            class="search-input"
            :placeholder="t('bankLedgersPage.searchPlaceholder')"
          />
        </div>

        <select v-model="accountFilter" class="filter-select">
          <option value="">{{ t('bankLedgersPage.allAccounts') }}</option>
          <option v-for="name in accountOptions" :key="name" :value="name">
            {{ name }}
          </option>
        </select>

        <select v-model="transactionTypeFilter" class="filter-select">
          <option value="">{{ t('bankLedgersPage.allTransactionTypes') }}</option>
          <option v-for="type in TRANSACTION_TYPES" :key="type" :value="type">
            {{ getTransactionTypeLabel(type) }}
          </option>
        </select>

        <select v-model="directionFilter" class="filter-select">
          <option value="">{{ t('bankLedgersPage.allDirections') }}</option>
          <option value="IN">{{ t('bankLedgersPage.directionIn') }}</option>
          <option value="OUT">{{ t('bankLedgersPage.directionOut') }}</option>
        </select>
      </div>

      <div class="toolbar-right">
        <div class="result-chip">{{ t('common.resultsCount', { count: filteredLedgers.length }) }}</div>
      </div>
    </section>

    <section v-if="errorMessage" class="alert error-alert">
      {{ errorMessage }}
    </section>

    <section class="table-card">
      <div class="table-header">
        <div>
          <h2>{{ t('bankLedgersPage.ledgerTransactions') }}</h2>
          <p>{{ t('bankLedgersPage.ledgerTransactionsNote') }}</p>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ t('common.createdAt') }}</th>
              <th>{{ t('bankLedgersPage.account') }}</th>
              <th>{{ t('bankLedgersPage.transactionType') }}</th>
              <th>{{ t('bankLedgersPage.direction') }}</th>
              <th>{{ t('common.amount') }}</th>
              <th>{{ t('bankLedgersPage.before') }}</th>
              <th>{{ t('bankLedgersPage.after') }}</th>
              <th>{{ t('bankLedgersPage.invoiceOrder') }}</th>
              <th>{{ t('common.description') }}</th>
              <th class="action-col">{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody v-if="loading">
            <tr>
              <td colspan="10" class="empty-row">{{ t('bankLedgersPage.loading') }}</td>
            </tr>
          </tbody>

          <tbody v-else-if="filteredLedgers.length === 0">
            <tr>
              <td colspan="10" class="empty-row">{{ t('bankLedgersPage.empty') }}</td>
            </tr>
          </tbody>

          <tbody v-else>
            <tr v-for="item in filteredLedgers" :key="item.id">
              <td>{{ formatDateTime(item.created_at) }}</td>

              <td>
                <div class="main-cell">
                  <div class="cell-title">{{ item.bank_account_name || '-' }}</div>
                  <div class="cell-subtitle">{{ item.shop_name || '-' }}</div>
                </div>
              </td>

              <td>
                <span class="type-badge transaction">
                  {{ getTransactionTypeLabel(item.transaction_type) }}
                </span>
              </td>

              <td>
                <span class="direction-badge" :class="item.direction === 'IN' ? 'in' : 'out'">
                  {{ item.direction === 'IN' ? t('bankLedgersPage.directionIn') : t('bankLedgersPage.directionOut') }}
                </span>
              </td>

              <td :class="item.direction === 'IN' ? 'money-in' : 'money-out'">
                {{ formatCurrency(item.amount) }}
              </td>

              <td>{{ formatCurrency(item.balance_before) }}</td>
              <td class="strong-money">{{ formatCurrency(item.balance_after) }}</td>

              <td>
                <div class="main-cell">
                  <div class="cell-title">
                    {{ item.reference_order_invoice || '-' }}
                  </div>
                  <div class="cell-subtitle">
                    {{ t('bankLedgersPage.orderId') }}: {{ item.reference_order ?? '-' }}
                  </div>
                </div>
              </td>

              <td class="description-cell">
                {{ item.description || '-' }}
              </td>

              <td>
                <button class="icon-btn view" @click="openDetail(item.id)">
                  {{ t('common.view') }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="showDetailModal" class="modal-overlay" @click.self="closeDetailModal">
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h3>{{ t('bankLedgersPage.detailTitle') }}</h3>
            <p>{{ t('bankLedgersPage.detailSubtitle') }}</p>
          </div>
          <button class="close-btn" @click="closeDetailModal">×</button>
        </div>

        <div class="modal-body">
          <div v-if="detailLoading" class="detail-loading">
            {{ t('bankLedgersPage.loadingDetail') }}
          </div>

          <div v-else-if="selectedLedger" class="detail-grid">
            <div class="detail-item">
              <label>ID</label>
              <p>#{{ selectedLedger.id }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('common.shop') }}</label>
              <p>{{ selectedLedger.shop_name || '-' }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('common.shopCode') }}</label>
              <p>{{ selectedLedger.shop_code || '-' }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.bankAccount') }}</label>
              <p>{{ selectedLedger.bank_account_name || '-' }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.transactionType') }}</label>
              <p>{{ getTransactionTypeLabel(selectedLedger.transaction_type) }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.direction') }}</label>
              <p>{{ selectedLedger.direction === 'IN' ? t('bankLedgersPage.directionIn') : t('bankLedgersPage.directionOut') }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('common.amount') }}</label>
              <p>{{ formatCurrency(selectedLedger.amount) }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.balanceBefore') }}</label>
              <p>{{ formatCurrency(selectedLedger.balance_before) }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.balanceAfter') }}</label>
              <p>{{ formatCurrency(selectedLedger.balance_after) }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.referenceInvoice') }}</label>
              <p>{{ selectedLedger.reference_order_invoice || '-' }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.referenceOrder') }}</label>
              <p>{{ selectedLedger.reference_order ?? '-' }}</p>
            </div>

            <div class="detail-item">
              <label>{{ t('bankLedgersPage.referencePayment') }}</label>
              <p>{{ selectedLedger.reference_payment ?? '-' }}</p>
            </div>

            <div class="detail-item detail-item-full">
              <label>{{ t('common.description') }}</label>
              <p>{{ selectedLedger.description || '-' }}</p>
            </div>

            <div class="detail-item detail-item-full">
              <label>{{ t('common.createdAt') }}</label>
              <p>{{ formatDateTime(selectedLedger.created_at) }}</p>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="secondary-btn" @click="closeDetailModal">{{ t('common.close') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/services/api'
import { getApiErrorMessage } from '@/utils/apiError'
import { ENDPOINTS } from '@/services/endpoints'

type Direction = 'IN' | 'OUT'

type TransactionType =
  | 'SALE_IN'
  | 'DEPOSIT'
  | 'WITHDRAW'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'REFUND_OUT'
  | 'ADJUSTMENT'

type BankLedger = {
  id: number
  shop_id: number
  shop_name: string
  shop_code: string
  bank_account: number
  bank_account_name: string
  transaction_type: TransactionType
  direction: Direction
  amount: string
  balance_before: string
  balance_after: string
  reference_order: number | null
  reference_order_invoice: string
  reference_payment: number | null
  description: string
  created_at: string
  created_by: number | null
}

const { t, locale } = useI18n()

const BANK_LEDGERS_ENDPOINT = ENDPOINTS.BANK_LEDGERS

const ledgers = ref<BankLedger[]>([])
const loading = ref(false)
const detailLoading = ref(false)
const errorMessage = ref('')

const search = ref('')
const transactionTypeFilter = ref('')
const directionFilter = ref('')
const accountFilter = ref('')

const showDetailModal = ref(false)
const selectedLedger = ref<BankLedger | null>(null)

const TRANSACTION_TYPES: TransactionType[] = [
  'SALE_IN',
  'DEPOSIT',
  'WITHDRAW',
  'TRANSFER_IN',
  'TRANSFER_OUT',
  'REFUND_OUT',
  'ADJUSTMENT',
]

const filteredLedgers = computed(() => {
  const keyword = search.value.trim().toLowerCase()

  return ledgers.value.filter((item) => {
    const matchesKeyword =
      !keyword ||
      item.bank_account_name?.toLowerCase().includes(keyword) ||
      item.description?.toLowerCase().includes(keyword) ||
      item.reference_order_invoice?.toLowerCase().includes(keyword) ||
      item.shop_name?.toLowerCase().includes(keyword)

    const matchesType =
      !transactionTypeFilter.value || item.transaction_type === transactionTypeFilter.value

    const matchesDirection =
      !directionFilter.value || item.direction === directionFilter.value

    const matchesAccount =
      !accountFilter.value || item.bank_account_name === accountFilter.value

    return matchesKeyword && matchesType && matchesDirection && matchesAccount
  })
})

const totalEntries = computed(() => filteredLedgers.value.length)

const totalIn = computed(() =>
  filteredLedgers.value
    .filter((item) => item.direction === 'IN')
    .reduce((sum, item) => sum + toNumber(item.amount), 0)
)

const totalOut = computed(() =>
  filteredLedgers.value
    .filter((item) => item.direction === 'OUT')
    .reduce((sum, item) => sum + toNumber(item.amount), 0)
)

const netFlow = computed(() => totalIn.value - totalOut.value)

const accountOptions = computed(() => {
  return [...new Set(ledgers.value.map((item) => item.bank_account_name).filter(Boolean))]
})

function extractRows(data: any) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function normalizeLedger(raw: any): BankLedger {
  return {
    id: Number(raw?.id ?? 0),
    shop_id: Number(raw?.shop_id ?? 0),
    shop_name: raw?.shop_name ?? '',
    shop_code: raw?.shop_code ?? '',
    bank_account: Number(raw?.bank_account ?? 0),
    bank_account_name: raw?.bank_account_name ?? '',
    transaction_type: (raw?.transaction_type ?? 'ADJUSTMENT') as TransactionType,
    direction: (raw?.direction ?? 'IN') as Direction,
    amount: String(raw?.amount ?? '0.00'),
    balance_before: String(raw?.balance_before ?? '0.00'),
    balance_after: String(raw?.balance_after ?? '0.00'),
    reference_order: raw?.reference_order ?? null,
    reference_order_invoice: raw?.reference_order_invoice ?? '',
    reference_payment: raw?.reference_payment ?? null,
    description: raw?.description ?? '',
    created_at: raw?.created_at ?? '',
    created_by: raw?.created_by ?? null,
  }
}

function toNumber(value: string | number | null | undefined) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

function getIntlLocale() {
  if (locale.value === 'id') return 'id-ID'
  if (locale.value === 'tet') return 'id-ID'
  return 'en-US'
}

function formatCurrency(value: string | number | null | undefined) {
  return new Intl.NumberFormat(getIntlLocale(), {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(toNumber(value))
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return '-'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat(getIntlLocale(), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function getTransactionTypeLabel(type: TransactionType | string) {
  switch (type) {
    case 'SALE_IN':
      return t('bankLedgersPage.transactionTypes.saleIn')
    case 'DEPOSIT':
      return t('bankLedgersPage.transactionTypes.deposit')
    case 'WITHDRAW':
      return t('bankLedgersPage.transactionTypes.withdraw')
    case 'TRANSFER_IN':
      return t('bankLedgersPage.transactionTypes.transferIn')
    case 'TRANSFER_OUT':
      return t('bankLedgersPage.transactionTypes.transferOut')
    case 'REFUND_OUT':
      return t('bankLedgersPage.transactionTypes.refundOut')
    case 'ADJUSTMENT':
      return t('bankLedgersPage.transactionTypes.adjustment')
    default:
      return type || '-'
  }
}

async function fetchLedgers() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(BANK_LEDGERS_ENDPOINT)
    const rows = extractRows(response.data)
    ledgers.value = rows.map(normalizeLedger)
  } catch (error: any) {
    console.error('Failed to load bank ledgers:', error)
    errorMessage.value = getApiErrorMessage(error, t('bankLedgersPage.messages.loadFailed'))
    ledgers.value = []
  } finally {
    loading.value = false
  }
}

async function openDetail(id: number) {
  detailLoading.value = true
  showDetailModal.value = true
  selectedLedger.value = null

  try {
    const response = await api.get(`${BANK_LEDGERS_ENDPOINT}${id}/`)
    selectedLedger.value = normalizeLedger(response.data)
  } catch (error: any) {
    console.error('Failed to load bank ledger detail:', error)
    errorMessage.value = getApiErrorMessage(error, t('bankLedgersPage.messages.loadDetailFailed'))
    showDetailModal.value = false
  } finally {
    detailLoading.value = false
  }
}

function closeDetailModal() {
  showDetailModal.value = false
  selectedLedger.value = null
}

onMounted(() => {
  fetchLedgers()
})
</script>

<style scoped>
.page {
  padding: 24px;
  background: var(--surface-subtle);
  min-height: 100%;
  color: var(--text-primary);
}

.hero-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  background: var(--surface);
  border: 1px solid var(--brand-50);
  border-radius: 24px;
  padding: 24px;
  margin-bottom: 20px;
}

.hero-badge {
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 10px;
}

.page-title {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
}

.page-subtitle {
  margin: 8px 0 0;
  color: var(--text-secondary);
  max-width: 680px;
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  gap: 12px;
}

.secondary-btn,
.icon-btn {
  border: none;
  border-radius: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.secondary-btn {
  background: var(--surface);
  color: var(--brand-600);
  border: 1px solid var(--brand-200);
  padding: 12px 18px;
}

.secondary-btn:hover {
  background: var(--brand-50);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  background: var(--surface);
  border: 1px solid var(--stroke);
  border-radius: 20px;
  padding: 18px;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.04);
}

.stat-label {
  margin: 0;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
}

.stat-value {
  margin: 10px 0 6px;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-note {
  margin: 0;
  color: var(--text-tertiary);
  font-size: 13px;
}

.money-in {
  color: var(--success-700);
  font-weight: 700;
}

.money-out {
  color: var(--danger-600);
  font-weight: 700;
}

.toolbar-card,
.table-card {
  background: var(--surface);
  border: 1px solid var(--stroke);
  border-radius: 22px;
  padding: 18px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.04);
}

.toolbar-card {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.toolbar-left {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  flex: 1;
}

.search-wrap {
  flex: 1;
  min-width: 260px;
}

.search-input,
.filter-select {
  width: 100%;
  border: 1px solid var(--stroke);
  border-radius: 14px;
  padding: 12px 14px;
  outline: none;
  font-size: 14px;
  background: var(--surface);
  color: var(--text-primary);
}

.search-input:focus,
.filter-select:focus {
  border-color: var(--brand-600);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand-600) 12%, transparent);
}

.filter-select {
  min-width: 190px;
  max-width: 240px;
}

.result-chip {
  display: inline-flex;
  align-items: center;
  padding: 10px 14px;
  border-radius: 999px;
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: 13px;
  font-weight: 600;
}

.alert {
  border-radius: 16px;
  padding: 14px 16px;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 600;
}

.error-alert {
  background: var(--surface-subtle);
  border: 1px solid var(--danger-200);
  color: var(--danger-600);
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.table-header h2 {
  margin: 0;
  font-size: 22px;
  color: var(--text-primary);
}

.table-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
}

.table-wrap {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  min-width: 1450px;
  border-collapse: collapse;
}

.data-table th {
  text-align: left;
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 700;
  padding: 14px 12px;
  border-bottom: 1px solid var(--stroke);
}

.data-table td {
  padding: 16px 12px;
  border-bottom: 1px solid var(--stroke-soft);
  vertical-align: middle;
  color: var(--text-primary);
}

.data-table tbody tr:hover {
  background: var(--surface-subtle);
}

.main-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cell-title {
  font-weight: 700;
  color: var(--text-primary);
}

.cell-subtitle {
  font-size: 12px;
  color: var(--text-secondary);
}

.type-badge,
.direction-badge {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 7px 12px;
  font-size: 12px;
  font-weight: 700;
}

.type-badge.transaction {
  background: var(--surface-subtle);
  color: var(--text-body);
}

.direction-badge.in {
  background: var(--success-50);
  color: var(--success-700);
}

.direction-badge.out {
  background: var(--danger-50);
  color: var(--danger-600);
}

.description-cell {
  max-width: 240px;
  white-space: normal;
  color: var(--text-body);
}

.strong-money {
  font-weight: 700;
}

.action-col {
  width: 120px;
}

.icon-btn.view {
  background: var(--brand-50);
  color: var(--brand-600);
  padding: 10px 12px;
}

.empty-row {
  text-align: center;
  color: var(--text-secondary);
  padding: 32px !important;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: grid;
  place-items: center;
  z-index: 2000;
  padding: 20px;
}

.modal-card {
  width: min(860px, 100%);
  background: var(--surface);
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 30px 60px rgba(15, 23, 42, 0.25);
}

.modal-header,
.modal-footer {
  padding: 20px 22px;
}

.modal-header {
  border-bottom: 1px solid var(--stroke-soft);
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.modal-header h3 {
  margin: 0;
  font-size: 24px;
  color: var(--text-primary);
}

.modal-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
}

.close-btn {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  border: none;
  background: var(--surface-subtle);
  color: var(--text-body);
  font-size: 24px;
  cursor: pointer;
}

.modal-body {
  padding: 22px;
}

.detail-loading {
  color: var(--text-secondary);
  font-weight: 600;
  padding: 20px 0;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.detail-item {
  background: var(--surface-subtle);
  border: 1px solid var(--stroke);
  border-radius: 16px;
  padding: 14px;
}

.detail-item-full {
  grid-column: 1 / -1;
}

.detail-item label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.detail-item p {
  margin: 0;
  color: var(--text-primary);
  font-weight: 600;
  line-height: 1.5;
}

.modal-footer {
  border-top: 1px solid var(--stroke-soft);
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@media (max-width: 1024px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .page {
    padding: 16px;
  }

  .hero-card {
    flex-direction: column;
    align-items: stretch;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }

  .modal-footer {
    flex-direction: column-reverse;
  }

  .modal-footer > * {
    width: 100%;
  }
}
</style>
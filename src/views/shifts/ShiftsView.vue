<template>
  <section class="shifts-page">
    <div class="page-header">
      <div class="page-title-wrap">
        <div>
          <h1 class="page-title">{{ t('shiftsPage.title') }}</h1>
          <p class="page-subtitle">
            {{ t('shiftsPage.subtitle') }}
          </p>
        </div>

        <nav class="breadcrumb">
          <span>{{ t('common.home') }}</span>
          <span class="sep">/</span>
          <span>{{ t('common.pos') }}</span>
          <span class="sep">/</span>
          <span class="current">{{ t('shiftsPage.title') }}</span>
        </nav>
      </div>

      <div class="header-actions">
        <button class="btn btn-light" @click="refreshAll">
          {{ t('shiftsPage.refreshCurrent') }}
        </button>

        <button
          v-if="!currentShift"
          class="btn btn-primary add-btn"
          @click="openShiftModal"
        >
          <span class="btn-icon">＋</span>
          {{ t('shiftsPage.openShift') }}
        </button>

        <button
          v-else
          class="btn btn-danger add-btn"
          @click="openCloseModal(currentShift)"
        >
          {{ t('shiftsPage.closeCurrentShift') }}
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">{{ t('shiftsPage.visibleShifts') }}</div>
        <div class="stat-value">{{ filteredShifts.length }}</div>
        <div class="stat-note">{{ t('shiftsPage.visibleShiftsNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('shiftsPage.openShifts') }}</div>
        <div class="stat-value">{{ openShiftsCount }}</div>
        <div class="stat-note">{{ t('shiftsPage.openShiftsNote') }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">{{ t('shiftsPage.currentShift') }}</div>
        <div class="stat-value">
          {{ currentShift ? `#${currentShift.id}` : '-' }}
        </div>
        <div class="stat-note">
          {{ currentShift ? t('shiftsPage.activeShiftExists') : t('shiftsPage.noActiveShift') }}
        </div>
      </div>
    </div>

    <div v-if="currentShift" class="current-shift-card">
      <div class="current-shift-top">
        <div>
          <h2>{{ t('shiftsPage.currentShiftTitle') }}</h2>
          <p>{{ t('shiftsPage.currentShiftSubtitle') }}</p>
        </div>

        <span class="status-badge status-open">{{ t('shiftsPage.open') }}</span>
      </div>

      <div class="current-shift-grid">
        <div class="info-box">
          <span class="label">{{ t('shiftsPage.shiftId') }}</span>
          <strong>#{{ currentShift.id }}</strong>
        </div>

        <div class="info-box">
          <span class="label">{{ t('shiftsPage.cashier') }}</span>
          <strong>{{ getCashierName(currentShift) }}</strong>
        </div>

        <div class="info-box">
          <span class="label">{{ t('shiftsPage.openedAt') }}</span>
          <strong>{{ formatDateTimeDisplay(getOpenedAt(currentShift)) }}</strong>
        </div>

        <div class="info-box">
          <span class="label">{{ t('shiftsPage.openingCash') }}</span>
          <strong>${{ formatMoney(getOpeningCash(currentShift)) }}</strong>
        </div>

        <div class="info-box">
          <span class="label">{{ t('shiftsPage.status') }}</span>
          <strong>{{ getShiftStatusLabel(currentShift) }}</strong>
        </div>
      </div>
    </div>

    <div class="toolbar-card">
      <div class="toolbar-grid">
        <div class="search-box toolbar-item toolbar-search">
          <span class="search-icon">⌕</span>
          <input
            v-model="search"
            type="text"
            :placeholder="t('shiftsPage.searchPlaceholder')"
          />
        </div>

        <div class="toolbar-item">
          <select v-model="statusFilter" class="filter-select">
            <option value="">{{ t('shiftsPage.allStatus') }}</option>
            <option value="open">{{ t('shiftsPage.open') }}</option>
            <option value="closed">{{ t('shiftsPage.closed') }}</option>
          </select>
        </div>

        <div class="toolbar-item">
          <input
            v-model="dateFilter"
            type="date"
            class="filter-input"
          />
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
          <h2>{{ t('shiftsPage.shiftList') }}</h2>
          <p>{{ t('shiftsPage.shiftsFound', { count: filteredShifts.length }) }}</p>
        </div>
      </div>

      <div v-if="loading" class="loading-state">
        {{ t('shiftsPage.loadingShifts') }}
      </div>

      <div v-else-if="errorMessage" class="error-state">
        {{ errorMessage }}
      </div>

      <div v-else class="table-wrapper desktop-table">
        <table class="shift-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>{{ t('shiftsPage.cashier') }}</th>
              <th>{{ t('shiftsPage.status') }}</th>
              <th>{{ t('shiftsPage.openedAt') }}</th>
              <th>{{ t('shiftsPage.closedAt') }}</th>
              <th>{{ t('shiftsPage.openingCash') }}</th>
              <th>{{ t('shiftsPage.closingCash') }}</th>
              <th class="text-right">{{ t('common.action') }}</th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="filteredShifts.length === 0">
              <td colspan="8" class="empty-cell">
                {{ t('shiftsPage.noShiftsFound') }}
              </td>
            </tr>

            <tr v-for="shift in filteredShifts" :key="shift.id">
              <td>
                <span class="id-badge">#{{ shift.id }}</span>
              </td>

              <td>
                <div class="cashier-block">
                  <div class="cashier-avatar">
                    {{ getInitials(getCashierName(shift)) }}
                  </div>
                  <div>
                    <div class="cashier-name">{{ getCashierName(shift) }}</div>
                    <div class="cashier-sub">{{ t('shiftsPage.cashierLabel') }}</div>
                  </div>
                </div>
              </td>

              <td>
                <span
                  :class="[
                    'status-badge',
                    getShiftStatusKey(shift) === 'open' ? 'status-open' : 'status-closed'
                  ]"
                >
                  {{ getShiftStatusLabel(shift) }}
                </span>
              </td>

              <td>
                <span class="table-value">
                  {{ formatDateTimeDisplay(getOpenedAt(shift)) }}
                </span>
              </td>
              <td>
                <span class="table-value">
                  {{ getClosedAt(shift) ? formatDateTimeDisplay(getClosedAt(shift)) : '-' }}
                </span>
              </td>
              <td>
                <span class="table-value">
                  ${{ formatMoney(getOpeningCash(shift)) }}
                </span>
              </td>
              <td>
                <span class="table-value">
                  {{ hasClosingCashValue(shift) ? `$${formatMoney(getClosingCash(shift))}` : '-' }}
                </span>
              </td>

              <td class="text-right">
                <div class="row-actions">
                  <button class="btn btn-sm btn-outline" @click="openViewModal(shift)">
                    {{ t('shiftsPage.view') }}
                  </button>

                  <button class="btn btn-sm btn-info" @click="fetchShiftReport(shift.id)">
                    {{ t('shiftsPage.report') }}
                  </button>

                  <button
                    v-if="getShiftStatusKey(shift) === 'open'"
                    class="btn btn-sm btn-warning"
                    @click="openCloseModal(shift)"
                  >
                    {{ t('shiftsPage.close') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="!loading && !errorMessage" class="mobile-list">
        <div v-if="filteredShifts.length === 0" class="mobile-empty">
          {{ t('shiftsPage.noShiftsFound') }}
        </div>

        <div
          v-for="shift in filteredShifts"
          :key="shift.id"
          class="mobile-card"
        >
          <div class="mobile-card-top">
            <div class="cashier-block">
              <div class="cashier-avatar">
                {{ getInitials(getCashierName(shift)) }}
              </div>
              <div>
                <div class="cashier-name">{{ getCashierName(shift) }}</div>
                <div class="cashier-sub">{{ t('shiftsPage.shiftNumber', { id: shift.id }) }}</div>
              </div>
            </div>

            <span
              :class="[
                'status-badge',
                getShiftStatusKey(shift) === 'open' ? 'status-open' : 'status-closed'
              ]"
            >
              {{ getShiftStatusLabel(shift) }}
            </span>
          </div>

          <div class="mobile-info-grid">
            <div class="info-item">
              <span class="label">{{ t('shiftsPage.openedAt') }}</span>
              <span class="value">{{ formatDateTimeDisplay(getOpenedAt(shift)) }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('shiftsPage.closedAt') }}</span>
              <span class="value">{{ getClosedAt(shift) ? formatDateTimeDisplay(getClosedAt(shift)) : '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('shiftsPage.openingCash') }}</span>
              <span class="value">${{ formatMoney(getOpeningCash(shift)) }}</span>
            </div>
            <div class="info-item">
              <span class="label">{{ t('shiftsPage.closingCash') }}</span>
              <span class="value">
                {{ hasClosingCashValue(shift) ? `$${formatMoney(getClosingCash(shift))}` : '-' }}
              </span>
            </div>
          </div>

          <div class="mobile-actions">
            <button class="btn btn-sm btn-outline" @click="openViewModal(shift)">
              {{ t('shiftsPage.view') }}
            </button>

            <button class="btn btn-sm btn-info" @click="fetchShiftReport(shift.id)">
              {{ t('shiftsPage.report') }}
            </button>

            <button
              v-if="getShiftStatusKey(shift) === 'open'"
              class="btn btn-sm btn-warning"
              @click="openCloseModal(shift)"
            >
              {{ t('shiftsPage.close') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <transition name="fade">
      <div v-if="showOpenModal" class="modal-overlay" @click.self="closeOpenModal">
        <div class="modal-card">
          <div class="modal-header">
            <div>
              <h3>{{ t('shiftsPage.openShiftTitle') }}</h3>
              <p>{{ t('shiftsPage.openShiftSubtitle') }}</p>
            </div>

            <button class="modal-close" @click="closeOpenModal">×</button>
          </div>

          <div class="modal-body">
            <form class="shift-form" @submit.prevent="submitOpenShift">
              <div class="form-grid single-col">
                <div class="form-group">
                  <label>{{ t('shiftsPage.shopId') }} <span>*</span></label>
                  <input
                    v-model="openForm.shop"
                    type="number"
                    min="1"
                    :placeholder="t('shiftsPage.shopIdPlaceholder')"
                    :disabled="openingShift"
                  />
                </div>

                <div class="form-group">
                  <label>{{ t('shiftsPage.openingCash') }} <span>*</span></label>
                  <input
                    v-model="openForm.opening_cash"
                    type="number"
                    min="0"
                    step="0.01"
                    :placeholder="t('shiftsPage.openingCashPlaceholder')"
                    :disabled="openingShift"
                  />
                </div>
              </div>

              <div v-if="openFormError" class="form-error">
                {{ openFormError }}
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-light modal-btn" @click="closeOpenModal">
                  {{ t('common.cancel') }}
                </button>
                <button type="submit" class="btn btn-primary modal-btn" :disabled="openingShift">
                  {{ openingShift ? t('shiftsPage.opening') : t('shiftsPage.openShift') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>

    <transition name="fade">
      <div v-if="showCloseModal" class="modal-overlay" @click.self="closeCloseModal">
        <div class="modal-card">
          <div class="modal-header">
            <div>
              <h3>{{ t('shiftsPage.closeShiftTitle') }}</h3>
              <p>{{ t('shiftsPage.closeShiftSubtitle') }}</p>
            </div>

            <button class="modal-close" @click="closeCloseModal">×</button>
          </div>

          <div class="modal-body">
            <form class="shift-form" @submit.prevent="submitCloseShift">
              <div class="form-grid single-col">
                <div class="form-group">
                  <label>{{ t('shiftsPage.shiftId') }}</label>
                  <input :value="closingShiftId || '-'" type="text" disabled />
                </div>

                <div class="form-group">
                  <label>{{ t('shiftsPage.closingCash') }} <span>*</span></label>
                  <input
                    v-model="closeForm.closing_cash"
                    type="number"
                    min="0"
                    step="0.01"
                    :placeholder="t('shiftsPage.closingCashPlaceholder')"
                    :disabled="closingShift"
                  />
                </div>
              </div>

              <div v-if="closeFormError" class="form-error">
                {{ closeFormError }}
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-light modal-btn" @click="closeCloseModal">
                  {{ t('common.cancel') }}
                </button>
                <button type="submit" class="btn btn-danger modal-btn" :disabled="closingShift">
                  {{ closingShift ? t('shiftsPage.closing') : t('shiftsPage.closeShiftTitle') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>

    <transition name="fade">
      <div v-if="showViewModal" class="modal-overlay" @click.self="closeViewModal">
        <div class="modal-card modal-lg">
          <div class="modal-header">
            <div>
              <h3>{{ t('shiftsPage.shiftDetailTitle') }}</h3>
              <p>{{ t('shiftsPage.shiftDetailSubtitle') }}</p>
            </div>

            <button class="modal-close" @click="closeViewModal">×</button>
          </div>

          <div class="modal-body">
            <div v-if="selectedShift" class="detail-grid">
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.shiftId') }}</span>
                <strong>#{{ selectedShift.id }}</strong>
              </div>
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.cashier') }}</span>
                <strong>{{ getCashierName(selectedShift) }}</strong>
              </div>
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.status') }}</span>
                <strong>{{ getShiftStatusLabel(selectedShift) }}</strong>
              </div>
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.openedAt') }}</span>
                <strong>{{ formatDateTimeDisplay(getOpenedAt(selectedShift)) }}</strong>
              </div>
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.closedAt') }}</span>
                <strong>{{ getClosedAt(selectedShift) ? formatDateTimeDisplay(getClosedAt(selectedShift)) : '-' }}</strong>
              </div>
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.openingCash') }}</span>
                <strong>${{ formatMoney(getOpeningCash(selectedShift)) }}</strong>
              </div>
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.closingCash') }}</span>
                <strong>{{ hasClosingCashValue(selectedShift) ? `$${formatMoney(getClosingCash(selectedShift))}` : '-' }}</strong>
              </div>
              <div class="detail-item">
                <span class="label">{{ t('shiftsPage.rawData') }}</span>
                <strong>{{ t('shiftsPage.rawDataAvailable') }}</strong>
              </div>
            </div>

            <pre v-if="selectedShift" class="json-preview">{{ JSON.stringify(selectedShift, null, 2) }}</pre>

            <div class="modal-footer">
              <button type="button" class="btn btn-primary modal-btn" @click="closeViewModal">
                {{ t('common.close') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <transition name="fade">
      <div v-if="showReportModal" class="modal-overlay" @click.self="closeReportModal">
        <div class="modal-card modal-lg">
          <div class="modal-header">
            <div>
              <h3>{{ t('shiftsPage.shiftReportTitle') }}</h3>
              <p>{{ t('shiftsPage.shiftReportSubtitle') }}</p>
            </div>

            <button class="modal-close" @click="closeReportModal">×</button>
          </div>

          <div class="modal-body">
            <pre class="json-preview">{{ JSON.stringify(shiftReport, null, 2) }}</pre>

            <div class="modal-footer">
              <button type="button" class="btn btn-primary modal-btn" @click="closeReportModal">
                {{ t('common.close') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/services/api'
import { getApiErrorMessage } from '@/utils/apiError'
import { ENDPOINTS } from '@/services/endpoints'

type ShiftRecord = Record<string, any>

const { t, locale } = useI18n()

const search = ref('')
const statusFilter = ref('')
const dateFilter = ref('')
const loading = ref(false)
const errorMessage = ref('')

const shifts = ref<ShiftRecord[]>([])
const currentShift = ref<ShiftRecord | null>(null)
const currentShopId = ref<number | null>(null)

const showOpenModal = ref(false)
const showCloseModal = ref(false)
const showViewModal = ref(false)
const showReportModal = ref(false)

const openingShift = ref(false)
const closingShift = ref(false)

const openFormError = ref('')
const closeFormError = ref('')

const openForm = ref({
  shop: '',
  opening_cash: '50.00',
})

const closeForm = ref({
  closing_cash: '0.00',
})

const closingShiftId = ref<number | null>(null)
const selectedShift = ref<ShiftRecord | null>(null)
const shiftReport = ref<any>(null)

function currentDateLocale() {
  const current = String(locale.value || 'en').toLowerCase()
  if (current === 'id') return 'id-ID'
  if (current === 'tet') return 'pt-PT'
  return 'en-US'
}

const filteredShifts = computed(() => {
  let result = [...shifts.value]
  const q = search.value.trim().toLowerCase()

  if (q) {
    result = result.filter((shift) => {
      return (
        String(shift?.id ?? '').toLowerCase().includes(q) ||
        getCashierName(shift).toLowerCase().includes(q) ||
        getShiftStatusLabel(shift).toLowerCase().includes(q)
      )
    })
  }

  if (statusFilter.value) {
    result = result.filter((shift) => getShiftStatusKey(shift) === statusFilter.value)
  }

  if (dateFilter.value) {
    result = result.filter((shift) => {
      const opened = getOpenedAt(shift)
      return opened ? opened.slice(0, 10) === dateFilter.value : false
    })
  }

  return result
})

const openShiftsCount = computed(() => {
  return shifts.value.filter((shift) => getShiftStatusKey(shift) === 'open').length
})

function resetFilters() {
  search.value = ''
  statusFilter.value = ''
  dateFilter.value = ''
}

function safeText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim() || fallback
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  return fallback
}

function firstDefined(...values: any[]) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  return null
}

function normalizeShift(raw: any): ShiftRecord {
  const row = raw?.shift && typeof raw.shift === 'object' ? raw.shift : raw || {}
  const report = row?.report && typeof row.report === 'object' ? row.report : raw?.report || {}
  const summary = row?.summary && typeof row.summary === 'object' ? row.summary : raw?.summary || {}
  const totals = row?.totals && typeof row.totals === 'object' ? row.totals : raw?.totals || {}

  return {
    ...row,
    id: firstDefined(row.id, raw?.id),
    shop: firstDefined(row.shop, raw?.shop),
    cashier: firstDefined(row.cashier, raw?.cashier),
    cashier_name: firstDefined(
      row.cashier_name,
      raw?.cashier_name,
      row.cashier?.full_name,
      row.cashier?.name,
      row.cashier?.username,
      raw?.cashier?.full_name,
      raw?.cashier?.name,
      raw?.cashier?.username,
      row.user?.full_name,
      row.user?.name,
      row.user?.username,
      raw?.user?.full_name,
      raw?.user?.name,
      raw?.user?.username,
      ''
    ),
    status: firstDefined(row.status, raw?.status, report?.status, summary?.status, ''),
    opened_at: firstDefined(
      row.opened_at,
      raw?.opened_at,
      report?.opened_at,
      summary?.opened_at,
      row.start_time,
      raw?.start_time,
      row.created_at,
      raw?.created_at,
      ''
    ),
    closed_at: firstDefined(
      row.closed_at,
      raw?.closed_at,
      report?.closed_at,
      summary?.closed_at,
      row.end_time,
      raw?.end_time,
      ''
    ),
    opening_cash: firstDefined(
      row.opening_cash,
      raw?.opening_cash,
      report?.opening_cash,
      summary?.opening_cash,
      totals?.opening_cash,
      row.open_cash,
      raw?.open_cash,
      0
    ),
    closing_cash: firstDefined(
      row.closing_cash,
      raw?.closing_cash,
      report?.closing_cash,
      summary?.closing_cash,
      totals?.closing_cash,
      row.close_cash,
      raw?.close_cash,
      null
    ),
  }
}

function getCashierName(shift: ShiftRecord): string {
  if (!shift || typeof shift !== 'object') return t('shiftsPage.cashier')

  const directCandidates = [
    shift.cashier_name,
    shift.user_name,
    shift.username,
    shift.staff_name,
    shift.cashier_display_name,
    shift.operator_name,
  ]

  for (const item of directCandidates) {
    const value = safeText(item)
    if (value) return value
  }

  const cashier = shift.cashier
  if (typeof cashier === 'string' || typeof cashier === 'number') {
    return safeText(cashier, t('shiftsPage.cashier'))
  }

  if (cashier && typeof cashier === 'object') {
    const nestedCandidates = [
      cashier.full_name,
      cashier.name,
      cashier.username,
      cashier.email,
      cashier.id,
    ]

    for (const item of nestedCandidates) {
      const value = safeText(item)
      if (value) return value
    }
  }

  return t('shiftsPage.cashier')
}

function getOpenedAt(shift: ShiftRecord): string {
  return safeText(
    firstDefined(
      shift?.opened_at,
      shift?.report?.opened_at,
      shift?.summary?.opened_at,
      shift?.start_time,
      shift?.created_at,
      ''
    ),
    ''
  )
}

function getClosedAt(shift: ShiftRecord): string {
  return safeText(
    firstDefined(
      shift?.closed_at,
      shift?.report?.closed_at,
      shift?.summary?.closed_at,
      shift?.end_time,
      ''
    ),
    ''
  )
}

function getOpeningCash(shift: ShiftRecord): number {
  const value = firstDefined(
    shift?.opening_cash,
    shift?.report?.opening_cash,
    shift?.summary?.opening_cash,
    shift?.totals?.opening_cash,
    shift?.open_cash,
    0
  )
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function getClosingCash(shift: ShiftRecord): number {
  const value = firstDefined(
    shift?.closing_cash,
    shift?.report?.closing_cash,
    shift?.summary?.closing_cash,
    shift?.totals?.closing_cash,
    shift?.close_cash,
    null
  )
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function hasClosingCashValue(shift: ShiftRecord): boolean {
  const value = firstDefined(
    shift?.closing_cash,
    shift?.report?.closing_cash,
    shift?.summary?.closing_cash,
    shift?.totals?.closing_cash,
    shift?.close_cash,
    null
  )
  return value !== null && value !== undefined && value !== ''
}

function getShiftStatusKey(shift: ShiftRecord): 'open' | 'closed' {
  const rawStatus = firstDefined(
    shift?.is_open,
    shift?.status,
    shift?.report?.status,
    shift?.summary?.status,
    null
  )

  if (typeof rawStatus === 'boolean') {
    return rawStatus ? 'open' : 'closed'
  }

  if (rawStatus !== null && rawStatus !== undefined) {
    const value = String(rawStatus).trim().toLowerCase()
    if (['open', 'opened', 'active'].includes(value)) return 'open'
    if (['closed', 'close', 'inactive'].includes(value)) return 'closed'
  }

  return getClosedAt(shift) ? 'closed' : 'open'
}

function getShiftStatusLabel(shift: ShiftRecord): string {
  return getShiftStatusKey(shift) === 'open' ? t('shiftsPage.open') : t('shiftsPage.closed')
}

function formatMoney(value: unknown): string {
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue.toFixed(2) : '0.00'
}

function formatDateTimeDisplay(value: string): string {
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

function getInitials(name: unknown): string {
  let safeName = ''

  if (typeof name === 'string') {
    safeName = name.trim()
  } else if (typeof name === 'number') {
    safeName = String(name)
  } else if (name && typeof name === 'object') {
    const obj = name as Record<string, any>
    safeName =
      safeText(obj.full_name) ||
      safeText(obj.name) ||
      safeText(obj.username) ||
      safeText(obj.email) ||
      ''
  }

  if (!safeName) return 'NA'

  const parts = safeName.split(/\s+/).filter(Boolean)

  if (parts.length === 0) return 'NA'
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()
}

async function fetchShopMe() {
  try {
    const response = await api.get(ENDPOINTS.SHOP_ME)
    const data = response.data || {}
    currentShopId.value = data.id || data.shop?.id || null

    if (currentShopId.value) {
      openForm.value.shop = String(currentShopId.value)
    }
  } catch {
    currentShopId.value = null
  }
}

async function fetchShifts() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(ENDPOINTS.SHIFTS)
    const data = response.data

    let rows: any[] = []

    if (Array.isArray(data)) {
      rows = data
    } else if (Array.isArray(data?.results)) {
      rows = data.results
    } else if (Array.isArray(data?.shifts)) {
      rows = data.shifts
    } else if (Array.isArray(data?.data)) {
      rows = data.data
    } else {
      rows = []
    }

    shifts.value = rows.map((item) => normalizeShift(item))
  } catch (error: any) {
    errorMessage.value =
      error?.response?.data?.detail ||
      error?.message ||
      t('shiftsPage.failedLoad')
    shifts.value = []
  } finally {
    loading.value = false
  }
}

async function fetchCurrentShift() {
  try {
    const response = await api.get(ENDPOINTS.SHIFTS_CURRENT)
    const data = response.data || null

    if (!data || data.open === false || !data.shift) {
      currentShift.value = null
      return
    }

    currentShift.value = normalizeShift(data.shift)
  } catch {
    currentShift.value = null
  }
}

async function refreshAll() {
  await Promise.all([fetchShopMe(), fetchShifts(), fetchCurrentShift()])
}

function openShiftModal() {
  openFormError.value = ''
  openForm.value.opening_cash = '50.00'

  if (currentShopId.value) {
    openForm.value.shop = String(currentShopId.value)
  }

  showOpenModal.value = true
}

function closeOpenModal() {
  showOpenModal.value = false
  openFormError.value = ''
}

function openCloseModal(shift: ShiftRecord) {
  closeFormError.value = ''
  closingShiftId.value = shift?.id ?? null
  closeForm.value.closing_cash = hasClosingCashValue(shift)
    ? String(getClosingCash(shift))
    : '0.00'
  showCloseModal.value = true
}

function closeCloseModal() {
  showCloseModal.value = false
  closingShiftId.value = null
  closeFormError.value = ''
}

function openViewModal(shift: ShiftRecord) {
  selectedShift.value = shift
  showViewModal.value = true
}

function closeViewModal() {
  selectedShift.value = null
  showViewModal.value = false
}

function closeReportModal() {
  shiftReport.value = null
  showReportModal.value = false
}

async function submitOpenShift() {
  openFormError.value = ''

  if (!openForm.value.shop) {
    openFormError.value = t('shiftsPage.shopIdRequired')
    return
  }

  if (Number(openForm.value.opening_cash) < 0) {
    openFormError.value = t('shiftsPage.openingCashCannotBeNegative')
    return
  }

  openingShift.value = true

  try {
    await api.post(ENDPOINTS.SHIFTS_OPEN, {
      shop: Number(openForm.value.shop),
      opening_cash: Number(openForm.value.opening_cash).toFixed(2),
    })

    await Promise.all([fetchShifts(), fetchCurrentShift()])
    closeOpenModal()
  } catch (error: any) {
    openFormError.value = getApiErrorMessage(error, t('shiftsPage.failedOpen'))
  } finally {
    openingShift.value = false
  }
}

async function submitCloseShift() {
  closeFormError.value = ''

  if (Number(closeForm.value.closing_cash) < 0) {
    closeFormError.value = t('shiftsPage.closingCashCannotBeNegative')
    return
  }

  closingShift.value = true

  try {
    if (closingShiftId.value) {
      await api.post(`${ENDPOINTS.SHIFTS}${closingShiftId.value}/close/`, {
        closing_cash: Number(closeForm.value.closing_cash).toFixed(2),
      })
    } else {
      await api.post(ENDPOINTS.SHIFTS_CLOSE, {
        closing_cash: Number(closeForm.value.closing_cash).toFixed(2),
      })
    }

    await Promise.all([fetchShifts(), fetchCurrentShift()])
    closeCloseModal()
  } catch (error: any) {
    closeFormError.value = getApiErrorMessage(error, t('shiftsPage.failedClose'))
  } finally {
    closingShift.value = false
  }
}

async function fetchShiftReport(id: number) {
  try {
    const response = await api.get(`${ENDPOINTS.SHIFTS}${id}/report/`)
    shiftReport.value = response.data || {}
    showReportModal.value = true
  } catch (error: any) {
    window.alert(
      error?.response?.data?.detail ||
      error?.message ||
      t('shiftsPage.failedReport')
    )
  }
}

onMounted(async () => {
  await refreshAll()
})
</script>

<style scoped>
.shifts-page {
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

.header-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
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
.table-card,
.current-shift-card {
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

.current-shift-card {
  padding: 20px;
  margin-bottom: 20px;
}

.current-shift-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  margin-bottom: 18px;
}

.current-shift-top h2 {
  margin: 0;
  font-size: 20px;
  color: var(--text-primary);
}

.current-shift-top p {
  margin: 6px 0 0;
  color: var(--text-secondary);
}

.current-shift-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
}

.info-box,
.detail-item {
  border: 1px solid var(--stroke-soft);
  border-radius: 16px;
  padding: 14px;
  background: var(--surface-subtle);
}

.info-box .label,
.detail-item .label {
  display: block;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.info-box strong,
.detail-item strong {
  color: var(--text-primary);
  word-break: break-word;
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

.table-wrapper {
  overflow-x: auto;
}

.shift-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1050px;
}

.shift-table th,
.shift-table td {
  padding: 16px;
  text-align: left;
  border-bottom: 1px solid var(--stroke-soft);
  vertical-align: middle;
}

.shift-table th {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
  background: var(--surface-subtle);
  white-space: nowrap;
}

.shift-table tbody tr:hover {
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

.cashier-block {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.cashier-avatar {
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

.cashier-name {
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.4;
  word-break: break-word;
}

.cashier-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.table-value {
  color: var(--text-primary);
  font-weight: 600;
  display: inline-block;
  min-width: 100px;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 76px;
  padding: 7px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.status-open {
  background: var(--success-50);
  color: var(--success-600);
}

.status-closed {
  background: var(--surface-subtle);
  color: var(--text-body);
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

.mobile-info-grid,
.detail-grid {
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
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--surface-subtle);
  color: var(--danger-600);
  font-size: 14px;
  font-weight: 600;
}

.json-preview {
  margin-top: 18px;
  padding: 16px;
  border-radius: 16px;
  background: var(--surface-inverse);
  color: var(--text-on-inverse);
  overflow: auto;
  font-size: 13px;
  line-height: 1.5;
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

.btn-info {
  background: var(--brand-50);
  color: var(--brand-600);
  border: 1px solid var(--brand-200);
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

.shift-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.single-col {
  grid-template-columns: 1fr;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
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
}

@media (max-width: 1024px) {
  .shifts-page {
    padding: 20px;
  }

  .stats-grid,
  .current-shift-grid,
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .shifts-page {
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

  .header-actions,
  .add-btn,
  .header-actions .btn {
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
  .stat-card,
  .current-shift-card {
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
  .mobile-actions,
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .mobile-actions .btn {
    height: 40px;
  }
}

@media (max-width: 480px) {
  .shifts-page {
    padding: 12px;
  }

  .page-title {
    font-size: 22px;
  }

  .breadcrumb {
    font-size: 12px;
    gap: 6px;
  }

  .stat-card,
  .current-shift-card {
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

  .cashier-avatar {
    width: 36px;
    height: 36px;
    font-size: 11px;
  }

  .status-badge {
    min-width: 70px;
    font-size: 11px;
    padding: 6px 10px;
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
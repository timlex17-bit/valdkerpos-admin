import { craftworkIcons, type CraftworkIcon } from './craftworkIcons.generated'

/**
 * Every icon the app draws: the Craftwork set plus the few shapes it lacks.
 *
 * The free Craftwork outline set has no chevrons, only arrows with shafts,
 * which read as "go somewhere" rather than "open/collapse". These are drawn
 * on the same 14px grid with the same round caps, so they sit in the set.
 */
const supplementIcons = {
  chevron_down: {
    viewBox: '0 0 14 14',
    body: '<path d="M3.5 5.25 7 8.75l3.5-3.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  chevron_left: {
    viewBox: '0 0 14 14',
    body: '<path d="M8.75 3.5 5.25 7l3.5 3.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  chevron_right: {
    viewBox: '0 0 14 14',
    body: '<path d="M5.25 3.5 8.75 7l-3.5 3.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
} satisfies Record<string, CraftworkIcon>

export const icons = { ...craftworkIcons, ...supplementIcons }

export type IconName = keyof typeof icons

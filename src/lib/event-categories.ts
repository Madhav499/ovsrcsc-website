/**
 * Kinds of institutional activity an event can be filed under. Stored as the
 * key on Event.category; labels live in the dictionaries (`event.category.<key>`).
 */
export const EVENT_CATEGORIES = [
  'exhibition',
  'school-visit',
  'astronomy',
  'workshop',
  'demonstration',
  'programme',
  'lecture',
  'competition',
  'special',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_CATEGORY_LABELS_EN: Record<EventCategory, string> = {
  exhibition: 'Science exhibition',
  'school-visit': 'School visit',
  astronomy: 'Astronomy',
  workshop: 'Workshop',
  demonstration: 'Scientific demonstration',
  programme: 'Educational programme',
  lecture: 'Lecture',
  competition: 'Competition',
  special: 'Special event',
};

export function isEventCategory(value: unknown): value is EventCategory {
  return typeof value === 'string' && (EVENT_CATEGORIES as readonly string[]).includes(value);
}

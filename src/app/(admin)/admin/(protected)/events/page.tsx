import { notFound } from 'next/navigation';
import { getActor } from '@/server/auth/actor';
import { listEventsForAdmin } from '@/server/services/events';
import { listSections } from '@/server/services/users';
import { listAlbumOptions, listImageOptions } from '@/server/services/pickers';
import { toInstitutionLocalInput } from '@/lib/dates';
import { hasPermission } from '@/lib/permissions';
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS_EN } from '@/lib/event-categories';
import CollectionEditor, {
  type CollectionField,
  type CollectionRow,
  type Labels,
} from '@/components/admin/collection-editor';
import { saveEventAction, archiveEventAction } from '@/server/actions/admin-events';

const labels: Labels = {
  singular: 'event',
  plural: 'Events',
  create: 'New event',
  edit: 'Edit event',
  save: 'Save event',
  cancel: 'Cancel',
  searchPlaceholder: 'Search events…',
  empty: 'No events yet. Publish your first programme on the calendar.',
  archive: 'Archive',
  translations: 'Translations',
  localeEn: 'English',
  localeGu: 'ગુજરાતી',
  localeHi: 'हिन्दी',
};

export default async function AdminEventsPage() {
  const actor = await getActor();
  if (!actor || !hasPermission(actor, 'event.view')) notFound();
  const canModerate = hasPermission(actor, 'event.publish');

  const [events, sections, albumOptions, imageOptions] = await Promise.all([
    listEventsForAdmin(actor),
    listSections(),
    listAlbumOptions(actor),
    listImageOptions(actor, 'event.view'),
  ]);
  const sectionOptions = sections.map((section) => ({ value: section.id, label: section.nameEn }));

  const rows: CollectionRow[] = events.map((event) => {
    const titleTranslation = event.translations.find((item) => item.locale === 'EN') ?? event.translations[0];
    const translations: Record<string, Record<string, string>> = {};
    for (const translation of event.translations) {
      translations[translation.locale.toLowerCase()] = {
        title: translation.title ?? '',
        summary: translation.summary ?? '',
        description: translation.description ?? '',
        location: translation.location ?? '',
      };
    }
    return {
      id: event.id,
      expectedUpdatedAt: event.updatedAt.toISOString(),
      searchIndex: titleTranslation?.title ?? event.slug,
      values: {
        sectionId: event.sectionId,
        section: event.section?.nameEn ?? '—',
        status: event.status,
        homepage: event.featured ? 'Homepage lead' : '',
        categoryLabel: event.category ? EVENT_CATEGORY_LABELS_EN[event.category as keyof typeof EVENT_CATEGORY_LABELS_EN] ?? '' : '',
        photos: event.albumId ? 'Photo album linked' : '',
        startAt: toInstitutionLocalInput(event.startAt),
        endAt: event.endAt ? toInstitutionLocalInput(event.endAt) : '',
        allDay: event.allDay,
        location: event.location ?? '',
        category: event.category ?? '',
        albumId: event.albumId ?? '',
        featured: event.featured,
        registrationEnabled: event.registrationEnabled,
        registrationDeadline: event.registrationDeadline ? toInstitutionLocalInput(event.registrationDeadline) : '',
        capacity: event.capacity ?? '',
        coverKey: event.coverKey ?? '',
        publish: event.status === 'PUBLISHED',
        wasPublished: event.status === 'PUBLISHED',
      },
      translations,
    };
  });

  const fields: CollectionField[] = [
    { kind: 'select', name: 'sectionId', label: 'Programme section', optionsFrom: 'sections', required: true },
    {
      kind: 'select',
      name: 'category',
      label: 'Kind of activity',
      options: EVENT_CATEGORIES.map((key) => ({ value: key, label: EVENT_CATEGORY_LABELS_EN[key] })),
    },
    { kind: 'datetime', name: 'startAt', label: 'Starts', required: true },
    { kind: 'datetime', name: 'endAt', label: 'Ends' },
    { kind: 'checkbox', name: 'allDay', label: 'All-day event (no visible time)' },
    { kind: 'text', name: 'location', label: 'Venue', placeholder: 'Science Centre auditorium' },
    {
      kind: 'select',
      name: 'albumId',
      label: 'Photo album',
      options: albumOptions,
      hint: 'Upload the photographs, captions and album cover in Photo gallery, then link the album here. Visitors see the photos on the event page.',
    },
    {
      kind: 'image',
      name: 'coverKey',
      label: 'Cover photograph',
      options: imageOptions,
      hint: 'Shown on the homepage and event listings. When empty, the linked album’s cover is used.',
    },
    {
      kind: 'checkbox',
      name: 'featured',
      label: canModerate
        ? 'Lead story on the homepage (replaces the current lead event)'
        : 'Lead story on the homepage (requires publish rights)',
    },
    { kind: 'checkbox', name: 'registrationEnabled', label: 'Accept online registrations' },
    { kind: 'datetime', name: 'registrationDeadline', label: 'Registration deadline' },
    { kind: 'number', name: 'capacity', label: 'Capacity', min: 0, hint: 'Optional — leave empty for unlimited seating.' },
    {
      kind: 'checkbox',
      name: 'publish',
      label: canModerate ? 'Published on the public site' : 'Publish request (requires publish rights)',
    },
  ];
  const defaults = {
    allDay: false,
    registrationEnabled: false,
    location: '',
    category: '',
    albumId: '',
    featured: false,
    registrationDeadline: '',
    capacity: '',
    coverKey: '',
    publish: false,
    wasPublished: false,
  };
  const translationFields: CollectionField[] = [
    { kind: 'text', name: 'title', label: 'Title', required: true },
    {
      kind: 'textarea',
      name: 'summary',
      label: 'Short summary',
      rows: 2,
      hint: 'One or two sentences for the homepage and listings (up to 320 characters).',
    },
    { kind: 'richtext', name: 'description', label: 'Description', required: true },
  ];

  return (
    <CollectionEditor
      rows={rows}
      columns={[
        { key: 'homepage', label: 'Homepage', type: 'badges' },
        { key: 'section', label: 'Section' },
        { key: 'categoryLabel', label: 'Kind' },
        { key: 'status', label: 'Status', type: 'status' },
        { key: 'startAt', label: 'Starts', type: 'datetime' },
        { key: 'photos', label: 'Photos' },
      ]}
      fields={fields}
      defaults={defaults}
      sectionOptions={sectionOptions}
      translationFields={translationFields}
      create={saveEventAction}
      update={saveEventAction}
      archive={canModerate ? archiveEventAction : undefined}
      labels={labels}
      locale="en"
    />
  );
}

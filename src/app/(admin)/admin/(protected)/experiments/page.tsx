import { notFound } from 'next/navigation';
import { getActor } from '@/server/auth/actor';
import { hasPermission } from '@/lib/permissions';
import { EXPERIMENT_LEVELS, SIMULATIONS } from '@/lib/simulations';
import { listExperimentCategories, listExperimentsForAdmin } from '@/server/services/experiments';
import { listImageOptions } from '@/server/services/pickers';
import {
  archiveExperimentAction,
  saveExperimentAction,
  saveExperimentCategoryAction,
} from '@/server/actions/admin-experiments';
import CollectionEditor, {
  type CollectionField,
  type CollectionRow,
  type Labels,
} from '@/components/admin/collection-editor';
import { ExperimentCategoryManager } from '@/components/admin/experiment-category-manager';

const labels: Labels = {
  singular: 'experiment',
  plural: 'Science Lab experiments',
  create: 'New experiment',
  edit: 'Edit experiment',
  save: 'Save experiment',
  cancel: 'Cancel',
  searchPlaceholder: 'Search experiments…',
  empty: 'No experiments yet. Write the first one for the Science Lab.',
  archive: 'Archive',
  translations: 'Experiment text',
  localeEn: 'English',
  localeGu: 'ગુજરાતી',
  localeHi: 'हिन्दी',
};

const LEVEL_LABEL: Record<(typeof EXPERIMENT_LEVELS)[number], string> = {
  introductory: 'Introductory',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export default async function AdminExperimentsPage() {
  const actor = await getActor();
  if (!actor || !hasPermission(actor, 'experiment.view')) notFound();
  const canPublish = hasPermission(actor, 'experiment.publish');

  const [experiments, categories, imageOptions] = await Promise.all([
    listExperimentsForAdmin(actor),
    listExperimentCategories(),
    listImageOptions(actor, 'experiment.view'),
  ]);

  const rows: CollectionRow[] = experiments.map((experiment) => {
    const en = experiment.translations.find((row) => row.locale === 'EN');
    const translations: Record<string, Record<string, string>> = {};
    for (const row of experiment.translations) {
      translations[row.locale.toLowerCase()] = {
        title: row.title,
        summary: row.summary,
        overview: row.overview,
        principle: row.principle ?? '',
        materials: row.materials ?? '',
        safety: row.safety ?? '',
        procedure: row.procedure ?? '',
        observations: row.observations ?? '',
        explanation: row.explanation ?? '',
        conclusion: row.conclusion ?? '',
      };
    }
    return {
      id: experiment.id,
      expectedUpdatedAt: experiment.updatedAt.toISOString(),
      searchIndex: en?.title ?? experiment.slug,
      values: {
        slug: experiment.slug,
        subject: experiment.category.nameEn,
        status: experiment.status,
        bench: experiment.simulation ? 'Interactive bench' : '',
        lead: experiment.featured ? 'Featured' : '',
        categoryId: experiment.categoryId,
        coverKey: experiment.coverKey ?? '',
        featured: experiment.featured,
        sortOrder: experiment.sortOrder,
        simulation: experiment.simulation ?? '',
        level: experiment.level ?? '',
        durationMinutes: experiment.durationMinutes ?? '',
        relatedIds: experiment.related.map((item) => item.id),
        publish: experiment.status === 'PUBLISHED',
        wasPublished: experiment.status === 'PUBLISHED',
      },
      translations,
    };
  });

  const relatedOptions = experiments
    .filter((experiment) => experiment.status !== 'ARCHIVED')
    .map((experiment) => ({
      value: experiment.id,
      label: `${experiment.translations.find((row) => row.locale === 'EN')?.title ?? experiment.slug}${experiment.status === 'PUBLISHED' ? '' : ' (draft)'}`,
    }));

  const fields: CollectionField[] = [
    {
      kind: 'select',
      name: 'categoryId',
      label: 'Subject',
      required: true,
      options: categories.map((category) => ({ value: category.id, label: category.nameEn })),
    },
    { kind: 'text', name: 'slug', label: 'Web address', placeholder: 'simple-pendulum', hint: 'Leave empty to create it from the title.' },
    {
      kind: 'select',
      name: 'simulation',
      label: 'Interactive bench',
      options: Object.entries(SIMULATIONS).map(([value, item]) => ({ value, label: item.label })),
      hint: 'Optional. Benches are built and checked by the developers; choose the one that matches this experiment.',
    },
    {
      kind: 'select',
      name: 'level',
      label: 'Level',
      options: EXPERIMENT_LEVELS.map((value) => ({ value, label: LEVEL_LABEL[value] })),
    },
    { kind: 'number', name: 'durationMinutes', label: 'Time needed (minutes)', min: 1, max: 600 },
    { kind: 'number', name: 'sortOrder', label: 'Order in lists', hint: 'Lower numbers come first.' },
    { kind: 'image', name: 'coverKey', label: 'Photograph', options: imageOptions, hint: 'Optional. Use a real photograph of the apparatus or the activity.' },
    {
      kind: 'multiselect',
      name: 'relatedIds',
      label: 'Related experiments',
      options: relatedOptions,
      placeholder: 'Related experiments can be chosen once there are other experiments.',
    },
    { kind: 'checkbox', name: 'featured', label: canPublish ? 'Feature on the Science Lab front page' : 'Feature (requires publishing rights)' },
    { kind: 'checkbox', name: 'publish', label: canPublish ? 'Published on the public site' : 'Publish request (requires publishing rights)' },
  ];

  const translationFields: CollectionField[] = [
    { kind: 'text', name: 'title', label: 'Title', required: true },
    { kind: 'textarea', name: 'summary', label: 'Summary', rows: 2, required: true, hint: 'One or two sentences shown in lists and search results.' },
    { kind: 'textarea', name: 'overview', label: 'Overview', rows: 4, required: true, hint: 'What visitors will do and why it is interesting. Separate paragraphs with a blank line.' },
    { kind: 'textarea', name: 'principle', label: 'Scientific principle', rows: 4 },
    { kind: 'textarea', name: 'materials', label: 'Materials and apparatus', rows: 5, hint: 'One item per line.' },
    { kind: 'textarea', name: 'safety', label: 'Safety', rows: 3, hint: 'Leave empty only if no precautions are needed.' },
    { kind: 'textarea', name: 'procedure', label: 'Procedure', rows: 7, hint: 'One step per line, in order.' },
    { kind: 'textarea', name: 'observations', label: 'Observations', rows: 4 },
    { kind: 'textarea', name: 'explanation', label: 'Scientific explanation', rows: 5 },
    { kind: 'textarea', name: 'conclusion', label: 'Conclusion', rows: 3 },
  ];

  return (
    <>
      <CollectionEditor
        rows={rows}
        columns={[
          { key: 'lead', label: 'Featured', type: 'badges' },
          { key: 'subject', label: 'Subject' },
          { key: 'status', label: 'Status', type: 'status' },
          { key: 'bench', label: 'Bench' },
        ]}
        fields={fields}
        defaults={{
          slug: '',
          categoryId: '',
          coverKey: '',
          featured: false,
          sortOrder: 0,
          simulation: '',
          level: '',
          durationMinutes: '',
          relatedIds: [],
          publish: false,
          wasPublished: false,
        }}
        translationFields={translationFields}
        create={saveExperimentAction}
        update={saveExperimentAction}
        archive={canPublish ? archiveExperimentAction : undefined}
        labels={labels}
        locale="en"
      />
      <ExperimentCategoryManager
        canEdit={canPublish}
        action={saveExperimentCategoryAction}
        rows={categories.map((category) => ({
          id: category.id,
          slug: category.slug,
          nameEn: category.nameEn,
          nameGu: category.nameGu,
          nameHi: category.nameHi,
          sortOrder: category.sortOrder,
          count: category._count.experiments,
        }))}
      />
    </>
  );
}

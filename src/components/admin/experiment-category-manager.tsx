'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, Plus, Trash2 } from 'lucide-react';
import type { AdminActionState } from '@/lib/admin-payload';

export interface CategoryRow {
  id: string;
  slug: string;
  nameEn: string;
  nameGu: string;
  nameHi: string;
  sortOrder: number;
  count: number;
}

type Action = (previous: AdminActionState, formData: FormData) => Promise<AdminActionState>;

function CategoryForm({ row, action, canEdit }: { row?: CategoryRow; action: Action; canEdit: boolean }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as AdminActionState);
  useEffect(() => {
    if (state.status === 'success') router.refresh();
  }, [state, router]);
  const idPrefix = `cat-${row?.id ?? 'new'}`;
  return (
    <form action={formAction} className="grid gap-3 px-6 py-4 sm:grid-cols-[1fr_1fr_1fr_5rem_auto] sm:items-end">
      {row ? <input type="hidden" name="id" value={row.id} /> : null}
      <div>
        <label htmlFor={`${idPrefix}-en`} className="admin-label">
          English{row ? <span className="font-normal normal-case text-ink-muted"> · /{row.slug} · {row.count} experiments</span> : null}
        </label>
        <input id={`${idPrefix}-en`} name="nameEn" defaultValue={row?.nameEn} required disabled={!canEdit} className="admin-input" />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-gu`} className="admin-label">ગુજરાતી</label>
        <input id={`${idPrefix}-gu`} name="nameGu" lang="gu" defaultValue={row?.nameGu} disabled={!canEdit} className="admin-input" />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-hi`} className="admin-label">हिन्दी</label>
        <input id={`${idPrefix}-hi`} name="nameHi" lang="hi" defaultValue={row?.nameHi} disabled={!canEdit} className="admin-input" />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-order`} className="admin-label">Order</label>
        <input id={`${idPrefix}-order`} name="sortOrder" type="number" defaultValue={row?.sortOrder ?? 90} disabled={!canEdit} className="admin-input" />
      </div>
      {canEdit ? (
        <div className="flex gap-2">
          <button type="submit" name="intent" value="save" disabled={pending} className="admin-btn admin-btn-outline !py-2 !text-xs">
            {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : row ? <Check className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
            {row ? 'Save' : 'Add subject'}
          </button>
          {row && row.count === 0 ? (
            <button type="submit" name="intent" value="delete" disabled={pending} className="admin-btn admin-btn-ghost !py-2 !text-xs" aria-label={`Remove ${row.nameEn}`}>
              <Trash2 className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
      {state.status === 'error' ? (
        <p role="alert" className="text-sm text-danger sm:col-span-5">{state.message}</p>
      ) : state.status === 'success' ? (
        <p role="status" className="text-sm text-ink-muted sm:col-span-5">{state.message}</p>
      ) : null}
    </form>
  );
}

/** Subjects of the Science Lab: names in all three languages, order, add and remove (when empty). */
export function ExperimentCategoryManager({ rows, action, canEdit }: { rows: CategoryRow[]; action: Action; canEdit: boolean }) {
  return (
    <section className="admin-card mt-6" aria-labelledby="experiment-subjects-title">
      <div className="border-b border-line px-6 py-4">
        <h2 id="experiment-subjects-title" className="font-display text-lg font-semibold">Subjects</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Visitors browse the Science Lab by subject. Names are short labels, so all three languages are written here.
          {canEdit ? '' : ' Only staff with publishing rights can change subjects.'}
        </p>
      </div>
      <div className="divide-y divide-line">
        {rows.map((row) => (
          <CategoryForm key={row.id} row={row} action={action} canEdit={canEdit} />
        ))}
        {canEdit ? <CategoryForm action={action} canEdit /> : null}
      </div>
    </section>
  );
}

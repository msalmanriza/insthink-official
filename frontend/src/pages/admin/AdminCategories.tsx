import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ActionIconButton,
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  ImagePicker,
  StatusBadge,
  fieldClass,
} from '../../components/admin/AdminUI'
import { useAdminData } from '../../context/useAdminData'
import { productPhotos } from '../../data/productImages'
import type { Category, CategoryStatus } from '../../types'

const IMAGE_OPTIONS = productPhotos.map((photo) => photo.src)

const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

interface CategoryForm {
  title: string
  slug: string
  description: string
  image: string
  status: CategoryStatus
}

const emptyForm = (): CategoryForm => ({
  title: '',
  slug: '',
  description: '',
  image: '',
  status: 'Active',
})

const toForm = (category: Category): CategoryForm => ({
  title: category.title,
  slug: category.slug,
  description: category.description,
  image: category.image,
  status: category.status,
})

export default function AdminCategories() {
  const { categories, createCategory, updateCategory, deleteCategory, showToast } = useAdminData()
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState<CategoryForm>(emptyForm)
  const [slugTouched, setSlugTouched] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return categories
    return categories.filter(
      (category) =>
        category.title.toLowerCase().includes(term) ||
        category.slug.toLowerCase().includes(term) ||
        category.description.toLowerCase().includes(term),
    )
  }, [categories, query])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setSlugTouched(false)
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (category: Category) => {
    setEditing(category)
    setForm(toForm(category))
    setSlugTouched(true)
    setErrors({})
    setModalOpen(true)
  }

  const updateTitle = (value: string) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    const slug = slugify(form.slug || form.title)
    if (!form.title.trim()) nextErrors.title = 'Category name is required.'
    if (!slug) nextErrors.slug = 'Slug is required.'
    if (slug && categories.some((category) => category.slug === slug && category.id !== editing?.id)) {
      nextErrors.slug = 'Another category already uses this slug.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const input = {
      title: form.title,
      slug,
      description: form.description,
      image: form.image,
      status: form.status,
    }

    try {
      if (editing) {
        await updateCategory(editing.id, input)
        showToast(`Updated ${form.title.trim()}`)
      } else {
        await createCategory(input)
        showToast(`Created ${form.title.trim()}`)
      }
      setModalOpen(false)
    } catch (submitError) {
      showToast(submitError instanceof Error ? submitError.message : 'Unable to save the category.')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteCategory(deleteTarget.id)
      showToast(`Deleted ${deleteTarget.title}`)
      setDeleteTarget(null)
    } catch (deleteError) {
      showToast(deleteError instanceof Error ? deleteError.message : 'Unable to delete the category.')
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Categories Management"
        description="Organize products into clear, shoppable categories."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-light-primary px-4 py-2 text-light-on-primary transition-colors hover:bg-light-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span className="font-label text-label-md">Add Category</span>
          </button>
        }
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex items-center rounded-full border border-light-outline-variant/60 bg-light-surface px-4 py-2 focus-within:border-light-primary w-full sm:w-80">
          <span className="material-symbols-outlined mr-2 text-[18px] text-light-on-surface-variant" aria-hidden="true">search</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search categories..."
            aria-label="Search categories"
            className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
          />
        </div>

        <div className="rounded-lg bg-light-surface border border-light-outline-variant/40 p-5 overflow-x-auto">
          {filtered.length === 0 ? (
            <EmptyState icon="category" title="No categories found" message="Create a category to start organizing products." />
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-2 pr-4 font-semibold">Category</th>
                  <th className="py-2 pr-4 font-semibold">Slug</th>
                  <th className="py-2 pr-4 font-semibold">Description</th>
                  <th className="py-2 pr-4 font-semibold text-right">Products</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((category) => (
                  <tr key={category.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-light-surface-container">
                          {category.image ? (
                            <img src={category.image} alt="" className="h-full w-full object-contain p-0.5" />
                          ) : (
                            <span className="material-symbols-outlined flex h-full w-full items-center justify-center text-[16px] text-light-on-surface-variant">category</span>
                          )}
                        </div>
                        <span className="font-label text-label-lg">{category.title}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-mono-sm text-light-on-surface-variant">{category.slug}</td>
                    <td className="py-2.5 pr-4 max-w-xs truncate text-light-on-surface-variant">{category.description || '—'}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{category.count}</td>
                    <td className="py-2.5 pr-4"><StatusBadge value={category.status} /></td>
                    <td className="py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <ActionIconButton label={`Edit ${category.title}`} icon="edit" onClick={() => openEdit(category)} />
                        <ActionIconButton label={`Delete ${category.title}`} icon="delete" tone="danger" onClick={() => setDeleteTarget(category)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <AdminModal
        open={modalOpen}
        title={editing ? 'Edit category' : 'Create category'}
        description="Categories power the storefront navigation and filters."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="category-form"
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">save</span>
              {editing ? 'Save changes' : 'Create category'}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Category name" error={errors.title}>
              <input value={form.title} onChange={(event) => updateTitle(event.target.value)} className={fieldClass} placeholder="Accessories" />
            </Field>
            <Field label="Slug" error={errors.slug} hint="Used in URLs and product filters.">
              <input
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true)
                  setForm((prev) => ({ ...prev, slug: event.target.value }))
                }}
                className={fieldClass}
                placeholder="accessories"
              />
            </Field>
          </div>
          <Field label="Description">
            <textarea value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} rows={3} className={fieldClass} placeholder="Bags, caps and finishing touches." />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as CategoryStatus }))} className={fieldClass}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </Field>
          <Field label="Category image">
            <ImagePicker value={form.image} onChange={(value) => setForm((prev) => ({ ...prev, image: value }))} images={IMAGE_OPTIONS} />
          </Field>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? ${
                deleteTarget.count > 0
                  ? `${deleteTarget.count} product(s) still reference it and will keep their category slug.`
                  : 'This category has no products.'
              }`
            : ''
        }
        confirmLabel="Delete category"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  )
}

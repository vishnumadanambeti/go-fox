import React, { useMemo, useState } from 'react'
import {
  Copy,
  Edit3,
  Eye,
  FolderPlus,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Users,
} from 'lucide-react'
import { del, get, patch, post, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { formatDate } from '../lib/format'
import { Badge, Button, EmptyState, Modal, Spinner, cx } from '../components/ui'
import { CreateListDrawer } from './crm'

type ListCategory = {
  id: string
  name: string
  description?: string | null
  list_count: number
}

export function ListsWorkspace() {
  const { toast, meta, refreshMeta } = useApp()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState<'all' | 'static' | 'dynamic'>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [editingList, setEditingList] = useState<Row | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Row | null>(null)

  // Category Management Modal state
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [catSearch, setCatSearch] = useState('')
  const [catName, setCatName] = useState('')
  const [catDesc, setCatDesc] = useState('')
  const [editingCat, setEditingCat] = useState<ListCategory | null>(null)
  const [catBusy, setCatBusy] = useState(false)
  const [reassignTarget, setReassignTarget] = useState('')

  const { data: listsRes, loading, reload: reloadLists } = useFetch<{ rows: Row[]; total: number }>(
    '/api/resources/lists?limit=100&sort=updated_at&dir=desc',
    [],
  )
  const { data: catsRes, reload: reloadCats } = useFetch<{ categories: ListCategory[] }>('/api/list-categories', [])

  const lists = listsRes?.rows ?? []
  const categories = catsRes?.categories ?? []

  const filteredLists = useMemo(() => {
    const q = search.trim().toLowerCase()
    return lists.filter((l) => {
      const isSmart = l.type === 'dynamic' || l.type === 'smart'
      if (typeFilter === 'static' && isSmart) return false
      if (typeFilter === 'dynamic' && !isSmart) return false
      if (categoryFilter !== 'all' && String(l.category ?? '').toLowerCase() !== categoryFilter.toLowerCase()) {
        return false
      }
      if (!q) return true
      return (
        String(l.name ?? '').toLowerCase().includes(q) ||
        String(l.category ?? '').toLowerCase().includes(q) ||
        String(l.description ?? '').toLowerCase().includes(q)
      )
    })
  }, [lists, search, categoryFilter, typeFilter])

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase()
    if (!q) return categories
    return categories.filter((c) => c.name.toLowerCase().includes(q) || String(c.description ?? '').toLowerCase().includes(q))
  }, [categories, catSearch])

  const getContactCount = (listRow: Row) => {
    const metaList = (meta?.lists ?? []).find((m) => m.id === listRow.id)
    return Number(metaList?.contact_count ?? listRow.contact_count ?? 0)
  }

  const getCreatorName = (ownerId: unknown) => {
    if (!ownerId) return 'Workspace'
    const u = (meta?.users ?? []).find((x) => x.id === ownerId)
    return String(u?.name ?? 'Workspace')
  }

  const handleDuplicate = async (listRow: Row) => {
    try {
      await post(`/api/lists/${listRow.id}/duplicate`, {})
      toast(`Duplicated "${listRow.name}".`, 'good')
      await refreshMeta()
      reloadLists()
    } catch (err: any) {
      toast(err?.message ?? 'Could not duplicate list.', 'bad')
    }
  }

  const handleDeleteList = async (listRow: Row) => {
    try {
      await del(`/api/resources/lists/${listRow.id}`)
      toast(`Deleted "${listRow.name}".`, 'good')
      setDeleteConfirm(null)
      await refreshMeta()
      reloadLists()
      reloadCats()
    } catch (err: any) {
      toast(err?.message ?? 'Could not delete list.', 'bad')
    }
  }

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = catName.trim()
    if (!clean) {
      toast('Category name is required.', 'bad')
      return
    }
    setCatBusy(true)
    try {
      if (editingCat) {
        await patch(`/api/list-categories/${editingCat.id}`, { name: clean, description: catDesc.trim() })
        toast(`Updated category "${clean}".`, 'good')
      } else {
        await post('/api/list-categories', { name: clean, description: catDesc.trim() })
        toast(`Created category "${clean}".`, 'good')
      }
      setCatName('')
      setCatDesc('')
      setEditingCat(null)
      reloadCats()
      reloadLists()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save category.', 'bad')
    } finally {
      setCatBusy(false)
    }
  }

  const handleDeleteCategory = async (cat: ListCategory) => {
    try {
      const qs = cat.list_count > 0 && reassignTarget ? `?reassign_to=${encodeURIComponent(reassignTarget)}` : ''
      await del(`/api/list-categories/${cat.id}${qs}`)
      toast(`Deleted category "${cat.name}".`, 'good')
      setReassignTarget('')
      reloadCats()
      reloadLists()
    } catch (err: any) {
      toast(err?.message ?? 'Could not delete category.', 'bad')
    }
  }

  return (
    <div className="flex flex-col bg-canvas w-full">
      {/* Header */}
      <div className="shrink-0 bg-surface px-6 pt-5 pb-4 w-full border-b border-line/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[22px] font-bold tracking-tight text-ink">Lists</h1>
              <span className="rounded-full bg-emerald-100/90 text-emerald-800 px-2.5 py-0.5 text-[11.5px] font-bold">
                {lists.length}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-muted font-medium">
              <Link to="/" className="hover:text-ink">Home</Link>
              <span>&gt;</span>
              <Link to="/marketing" className="hover:text-ink">Marketing</Link>
              <span>&gt;</span>
              <span className="text-ink">Lists</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => setCatModalOpen(true)}>
              <FolderPlus size={14} /> Add Category
            </Button>
            <button
              type="button"
              onClick={() => {
                reloadLists()
                reloadCats()
              }}
              title="Refresh lists"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs cursor-pointer"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setEditingList(null)
                setCreateOpen(true)
              }}
              className="bg-[#FF5A1F] hover:bg-[#E54F17] text-white"
            >
              <Plus size={14} /> Create List
            </Button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search lists…"
                className="h-9 w-60 rounded-xl border border-line bg-surface pl-9 pr-3 text-[12.5px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-xl border border-line bg-surface px-3 text-[12px] font-medium text-ink"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({c.list_count})
                </option>
              ))}
            </select>

            <div className="flex items-center rounded-xl border border-line bg-surface-2/60 p-0.5 text-[12px]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'static', label: 'Static' },
                  { id: 'dynamic', label: 'Smart' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={cx(
                    'rounded-lg px-3 py-1 font-semibold transition cursor-pointer',
                    typeFilter === t.id ? 'bg-surface text-accent shadow-2xs' : 'text-muted hover:text-ink',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-[12px] text-muted">
            Showing {filteredLists.length} of {lists.length} list(s)
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 w-full">
        {loading && lists.length === 0 ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner label="Loading audience lists…" />
          </div>
        ) : filteredLists.length === 0 ? (
          <EmptyState
            icon={<Layers size={22} />}
            title={search || categoryFilter !== 'all' ? 'No matching lists' : 'No audience lists yet'}
            description={
              search || categoryFilter !== 'all'
                ? 'Adjust your search or category filter to view lists.'
                : 'Create your first Static or Smart List to segment contacts for campaigns and workflows.'
            }
            action={
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setEditingList(null)
                  setCreateOpen(true)
                }}
              >
                <Plus size={14} /> Create First List
              </Button>
            }
          />
        ) : (
          <div className="rounded-2xl border border-line bg-surface shadow-xs overflow-x-auto gx-scroll">
            <table className="gx-table min-w-[920px] w-full text-left">
              <thead>
                <tr>
                  <th>List Name</th>
                  <th>List Type</th>
                  <th>Category</th>
                  <th>Total Contacts</th>
                  <th>Created By</th>
                  <th>Created Date</th>
                  <th>Last Updated</th>
                  <th className="text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLists.map((listRow) => {
                  const isSmart = listRow.type === 'dynamic' || listRow.type === 'smart'
                  return (
                    <tr
                      key={String(listRow.id)}
                      className="cursor-pointer"
                      onClick={() => navigate(`/lists/${listRow.id}`)}
                    >
                      <td className="font-semibold text-ink">{String(listRow.name ?? 'Untitled')}</td>
                      <td>
                        <Badge tone={isSmart ? 'accent' : 'default'}>
                          {isSmart ? (
                            <span className="inline-flex items-center gap-1">
                              <Sparkles size={10} /> Smart
                            </span>
                          ) : (
                            'Static'
                          )}
                        </Badge>
                      </td>
                      <td>
                        <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink">
                          <Tag size={10} className="text-muted" />
                          {String(listRow.category || 'General')}
                        </span>
                      </td>
                      <td className="font-bold tabular-nums">{getContactCount(listRow)}</td>
                      <td className="text-muted">{getCreatorName(listRow.owner_id)}</td>
                      <td className="text-muted">{listRow.created_at ? formatDate(listRow.created_at, 'day') : '—'}</td>
                      <td className="text-muted">{listRow.updated_at ? formatDate(listRow.updated_at, 'day') : '—'}</td>
                      <td className="text-right pr-4" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/lists/${listRow.id}`)}
                            title="View list"
                            className="rounded p-1.5 text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingList(listRow)
                              setCreateOpen(true)
                            }}
                            title="Edit list"
                            className="rounded p-1.5 text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(listRow)}
                            title="Duplicate list"
                            className="rounded p-1.5 text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm(listRow)}
                            title="Delete list"
                            className="rounded p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit List Drawer */}
      <CreateListDrawer
        open={createOpen}
        record={editingList}
        onClose={() => setCreateOpen(false)}
        onSaved={() => {
          setCreateOpen(false)
          reloadLists()
          reloadCats()
        }}
      />

      {/* Category Management Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => {
          setCatModalOpen(false)
          setEditingCat(null)
          setCatName('')
          setCatDesc('')
        }}
        title="Manage List Categories"
        wide
      >
        <div className="space-y-5">
          <form onSubmit={handleSaveCategory} className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2.5">
            <div className="text-[11.5px] font-bold uppercase tracking-wider text-muted">
              {editingCat ? `Edit Category: ${editingCat.name}` : 'Create New Category'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category name *"
                className="gx-input"
              />
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Optional description"
                className="gx-input"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              {editingCat && (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingCat(null)
                    setCatName('')
                    setCatDesc('')
                  }}
                >
                  Cancel Edit
                </Button>
              )}
              <Button size="sm" variant="primary" type="submit" loading={catBusy}>
                {editingCat ? 'Save Category' : 'Add Category'}
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            <input
              type="text"
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Search categories…"
              className="gx-input w-full text-[12px]"
            />
            <div className="max-h-64 overflow-y-auto gx-scroll divide-y divide-line rounded-xl border border-line">
              {filteredCategories.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-[12.5px]">
                  <div>
                    <div className="font-semibold text-ink">{c.name}</div>
                    {c.description ? <div className="text-[11px] text-muted">{c.description}</div> : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{c.list_count} list(s)</Badge>
                    {c.list_count > 0 && categories.length > 1 && (
                      <select
                        value={reassignTarget}
                        onChange={(e) => setReassignTarget(e.target.value)}
                        className="gx-select h-7 text-[11px]"
                        title="Reassign before delete"
                      >
                        <option value="">Reassign to…</option>
                        {categories
                          .filter((other) => other.id !== c.id)
                          .map((other) => (
                            <option key={other.id} value={other.name}>
                              {other.name}
                            </option>
                          ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(c)
                        setCatName(c.name)
                        setCatDesc(c.description ?? '')
                      }}
                      className="rounded p-1 text-muted hover:text-ink cursor-pointer"
                      title="Edit category"
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(c)}
                      className="rounded p-1 text-muted hover:text-rose-600 cursor-pointer"
                      title="Delete category"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Delete List Confirmation */}
      <Modal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title="Delete List"
        footer={
          <>
            <Button size="sm" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onClick={() => deleteConfirm && void handleDeleteList(deleteConfirm)}>
              Delete List
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">
          Delete list <strong className="text-ink">{deleteConfirm?.name}</strong>? This will remove the segment and its membership links.
        </p>
      </Modal>
    </div>
  )
}

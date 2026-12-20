import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Loader2,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'

const CATEGORIES = ['공지', '소식', '행사']
const EMPTY_FORM = {
  title: '',
  category: '공지',
  content: '',
  pinned: false,
  published: true,
}

function formatDate(ts) {
  const d = ts?.toDate?.()
  if (!d) return '방금 전'
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default function Board({
  posts,
  isAdmin,
  loading,
  error,
  onCreatePost,
  onUpdatePost,
  onDeletePost,
}) {
  const [categoryFilter, setCategoryFilter] = useState('전체')
  const [openId, setOpenId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const visiblePosts = useMemo(() => {
    const list = isAdmin ? posts : posts.filter((p) => p.published)
    const filtered =
      categoryFilter === '전체'
        ? list
        : list.filter((p) => p.category === categoryFilter)
    return [...filtered].sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1
      const aTime = a.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER
      const bTime = b.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER
      return bTime - aTime
    })
  }, [posts, isAdmin, categoryFilter])

  const openNewForm = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setFormOpen(true)
  }

  const openEditForm = (post) => {
    setEditingId(post.id)
    setForm({
      title: post.title || '',
      category: post.category || '공지',
      content: post.content || '',
      pinned: Boolean(post.pinned),
      published: post.published !== false,
    })
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      setFormError('제목과 내용을 모두 입력해 주세요.')
      return
    }
    setSaving(true)
    setFormError('')
    const payload = {
      title: form.title.trim(),
      category: form.category,
      content: form.content.trim(),
      pinned: form.pinned,
      published: form.published,
    }
    try {
      if (editingId) {
        await onUpdatePost(editingId, payload)
        setOpenId(editingId)
      } else {
        const newId = await onCreatePost(payload)
        setOpenId(newId)
      }
      closeForm()
    } catch (err) {
      setFormError(
        err?.code === 'permission-denied'
          ? '저장 권한이 없습니다. Firebase 콘솔의 Firestore 규칙에 게시판(posts) 규칙이 추가되었는지 확인해 주세요.'
          : `저장 중 오류가 발생했습니다. (${err?.message || '알 수 없는 오류'})`
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 border border-slate-300 text-[#0B1A2E]">
            <Megaphone className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#0B1A2E]">게시판</h2>
            <p className="text-xs text-[#1E3A5F]">
              연구실 공지, 소식, 행사 안내를 확인하세요
            </p>
          </div>
        </div>
        {isAdmin && !formOpen && (
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#1B3B66] cursor-pointer"
          >
            <Plus className="h-4 w-4" />새 글 쓰기
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">게시글을 불러오지 못했습니다</p>
            <p className="text-xs text-rose-800 mt-1">{error}</p>
          </div>
        </div>
      )}

      {isAdmin && formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-[#0F2A4A]/30 p-4 sm:p-5 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B1A2E]">
              {editingId ? '게시글 수정' : '새 게시글 작성'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg p-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="작성 취소"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2A4A] focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="제목을 입력하세요"
              className="sm:col-span-3 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-[#0F2A4A] focus:outline-none"
            />
          </div>

          <textarea
            rows={8}
            value={form.content}
            onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
            placeholder="내용을 입력하세요"
            className="w-full rounded-xl border border-slate-300 p-3 text-sm leading-relaxed focus:border-[#0F2A4A] focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-800">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm((f) => ({ ...f, pinned: e.target.checked }))}
              />
              맨 위에 고정
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
              />
              방문자에게 공개
            </label>
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-xs text-rose-800">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="rounded-xl px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B3B66] cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {editingId ? '수정 저장' : '게시하기'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1.5">
        {['전체', ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#0F2A4A] text-white'
                : 'bg-slate-50 text-[#0F2A4A] hover:bg-slate-200 border border-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-200">
        {loading ? (
          <div className="py-10 text-center text-sm text-slate-600">
            <Loader2 className="h-6 w-6 animate-spin text-[#0B1A2E] mx-auto mb-2" />
            불러오는 중...
          </div>
        ) : visiblePosts.length === 0 ? (
          error ? null : <p className="py-10 text-center text-sm text-slate-600">
            {isAdmin
              ? '아직 게시글이 없습니다. 위의 "새 글 쓰기"로 첫 글을 올려 보세요.'
              : '아직 등록된 게시글이 없습니다.'}
          </p>
        ) : (
          visiblePosts.map((post) => {
            const isOpen = openId === post.id
            return (
              <article key={post.id} className={post.pinned ? 'bg-slate-50' : ''}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : post.id)}
                  className="w-full text-left px-4 sm:px-5 py-3.5 flex items-center gap-3 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="shrink-0 inline-flex items-center rounded-md bg-slate-50 border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-[#0B1A2E]">
                    {post.category}
                  </span>
                  {post.pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-[#1E3A5F]" />}
                  <span className="flex-1 text-sm font-semibold text-[#0B1A2E] truncate">
                    {post.title}
                  </span>
                  {isAdmin && !post.published && (
                    <span className="shrink-0 inline-flex items-center gap-1 text-[11px] text-slate-600">
                      <EyeOff className="h-3 w-3" />
                      비공개
                    </span>
                  )}
                  <span className="shrink-0 text-xs text-slate-600">
                    {formatDate(post.createdAt)}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-600" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-600" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-4 space-y-3">
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {post.content}
                    </p>
                    {isAdmin && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(post)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#0B1A2E] hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          수정
                        </button>
                        {confirmDeleteId === post.id ? (
                          <span className="flex items-center gap-2 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-300 text-xs">
                            <span className="text-rose-800">정말 삭제할까요?</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeletePost(post.id)
                                setConfirmDeleteId(null)
                                setOpenId(null)
                              }}
                              className="font-bold text-rose-700 hover:underline cursor-pointer"
                            >
                              삭제
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-slate-700 hover:underline cursor-pointer"
                            >
                              취소
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(post.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            삭제
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>
    </section>
  )
}

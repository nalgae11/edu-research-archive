import { useMemo, useState } from 'react'
import {
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react'

const RESOURCE_TYPES = ['학술 논문', '수업 자료', '정책 보고서', '발표 자료']

const EMPTY_FORM = {
  title: '',
  authors: '',
  venue: '',
  year: String(new Date().getFullYear()),
  type: '학술 논문',
  summary: '',
  tagsText: '',
  externalUrl: '',
  featured: false,
  published: true,
}

function getDomainLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return '외부 링크'
  }
}

export default function ResearchArchive({
  items,
  isAdmin,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState('전체')
  const [selectedType, setSelectedType] = useState('전체')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)

  const visibleBaseItems = useMemo(
    () => (isAdmin ? items : items.filter((item) => item.published)),
    [items, isAdmin]
  )

  const allTags = useMemo(() => {
    const tagSet = new Set()
    visibleBaseItems.forEach((item) => {
      item.tags.forEach((tag) => tagSet.add(tag))
    })
    return ['전체', ...Array.from(tagSet)]
  }, [visibleBaseItems])

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return visibleBaseItems.filter((item) => {
      const matchesTag =
        selectedTag === '전체' || item.tags.includes(selectedTag)
      const matchesType =
        selectedType === '전체' || item.type === selectedType
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query) ||
        item.authors.toLowerCase().includes(query) ||
        item.venue.toLowerCase().includes(query) ||
        item.tags.some((t) => t.toLowerCase().includes(query))
      return matchesTag && matchesType && matchesQuery
    })
  }, [visibleBaseItems, searchQuery, selectedTag, selectedType])

  const openCreateForm = () => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setShowForm(true)
  }

  const openEditForm = (item) => {
    setEditingId(item.id)
    setFormData({
      title: item.title,
      authors: item.authors,
      venue: item.venue,
      year: item.year,
      type: item.type,
      summary: item.summary,
      tagsText: item.tags.join(', '),
      externalUrl: item.externalUrl,
      featured: Boolean(item.featured),
      published: Boolean(item.published),
    })
    setShowForm(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.summary.trim()) return

    const tags = formData.tagsText
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    const payload = {
      title: formData.title.trim(),
      authors: formData.authors.trim() || '강현주',
      venue: formData.venue.trim() || '개인 연구 아카이브',
      year: formData.year.trim() || String(new Date().getFullYear()),
      type: formData.type,
      summary: formData.summary.trim(),
      tags: tags.length > 0 ? tags : ['교육학'],
      externalUrl: formData.externalUrl.trim() || 'https://scholar.google.com',
      featured: formData.featured,
      published: formData.published,
    }

    if (editingId) {
      onUpdateItem(editingId, payload)
    } else {
      onAddItem(payload)
    }

    setShowForm(false)
    setEditingId(null)
    setFormData(EMPTY_FORM)
  }

  return (
    <section className="space-y-6">
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="논문 제목, 요약, 키워드, 학술지 이름으로 검색하세요..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 pl-10 pr-9 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#1E3A5F] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="검색어 지우기"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              aria-label="자료 유형 필터"
              className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-[#1E3A5F] focus:outline-none"
            >
              <option value="전체">모든 자료 유형</option>
              {RESOURCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            {isAdmin && (
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162d4a] transition-colors shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />새 자료 등록
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
            <Tag className="h-3.5 w-3.5" />
            주제 태그:
          </span>
          {allTags.map((tag) => {
            const active = selectedTag === tag
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
                }`}
              >
                {tag === '전체' ? '전체' : `#${tag}`}
              </button>
            )
          })}
        </div>
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border-2 border-[#1E3A5F]/20 p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? '연구 자료 수정하기' : '새 연구 자료 등록하기'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="닫기"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                자료 제목 *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="예: AI 시대 교사의 피드백 역량 연구"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                저자 / 소속
              </label>
              <input
                type="text"
                value={formData.authors}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, authors: e.target.value }))
                }
                placeholder="예: 강현주 (2025)"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                게재 학술지 / 출처
              </label>
              <input
                type="text"
                value={formData.venue}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, venue: e.target.value }))
                }
                placeholder="예: 교육공학연구"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                자료 유형
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, type: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              >
                {RESOURCE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                발행 연도
              </label>
              <input
                type="text"
                value={formData.year}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, year: e.target.value }))
                }
                placeholder="2025"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                핵심 요약 *
              </label>
              <textarea
                required
                rows={3}
                value={formData.summary}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, summary: e.target.value }))
                }
                placeholder="연구 목적, 대상, 핵심 시사점을 2~3문장으로 적어주세요."
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                태그 (쉼표로 구분)
              </label>
              <input
                type="text"
                value={formData.tagsText}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, tagsText: e.target.value }))
                }
                placeholder="예: AI 교육, 수업 설계, 질적연구"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                외부 파일 / 논문 링크 (URL)
              </label>
              <input
                type="url"
                value={formData.externalUrl}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    externalUrl: e.target.value,
                  }))
                }
                placeholder="https://..."
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <div className="flex flex-wrap items-center gap-5 text-sm text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.published}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      published: e.target.checked,
                    }))
                  }
                  className="rounded border-stone-300 text-[#1E3A5F]"
                />
                방문자 화면에 공개하기
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.featured}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      featured: e.target.checked,
                    }))
                  }
                  className="rounded border-stone-300 text-[#1E3A5F]"
                />
                대표 연구로 표시
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-slate-600 hover:bg-stone-50 cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1E3A5F] text-sm font-semibold text-white hover:bg-[#162d4a] cursor-pointer"
              >
                {editingId ? '수정 저장' : '아카이브에 추가'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 px-1">
        <span>
          총 <strong className="text-slate-800">{filteredItems.length}</strong>건의
          연구 자료가 표시되고 있습니다.
        </span>
        {(selectedTag !== '전체' || selectedType !== '전체' || searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setSelectedTag('전체')
              setSelectedType('전체')
              setSearchQuery('')
            }}
            className="text-[#1E3A5F] font-medium hover:underline cursor-pointer"
          >
            필터 초기화
          </button>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-2">
          <FileText className="h-9 w-9 text-slate-300 mx-auto" />
          <p className="text-base font-semibold text-slate-700">
            조건에 맞는 연구 자료가 없습니다.
          </p>
          <p className="text-sm text-slate-500">
            다른 검색어를 입력하거나 선택된 주제 태그를 해제해 보세요.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4 transition-shadow hover:shadow-md ${
                item.published
                  ? 'border-stone-200'
                  : 'border-dashed border-amber-300 bg-amber-50/30'
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {item.year}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800 border border-sky-100">
                      {item.type}
                    </span>
                    {item.featured && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
                        <Sparkles className="h-3 w-3" />
                        대표 연구
                      </span>
                    )}
                    {!item.published && (
                      <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        비공개 (관리자만 보임)
                      </span>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-stone-100 hover:text-slate-800 cursor-pointer"
                        title="자료 수정"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {deleteConfirmId === item.id ? (
                        <div className="flex items-center gap-1 bg-rose-50 px-2 py-1 rounded-lg border border-rose-200">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteItem(item.id)
                              setDeleteConfirmId(null)
                            }}
                            className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                          >
                            삭제 확인
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer ml-1"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          title="자료 삭제"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {item.authors} · {item.venue}
                  </p>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className="px-2.5 py-0.5 rounded-full bg-stone-100 text-xs text-slate-600 hover:bg-stone-200 transition-colors cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                <a
                  href={item.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-[#1E3A5F] hover:text-white text-slate-800 px-3 py-1.5 text-xs font-semibold transition-colors"
                >
                  <span>외부 논문/자료 열람</span>
                  <span className="opacity-65 font-normal hidden sm:inline">
                    ({getDomainLabel(item.externalUrl)})
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

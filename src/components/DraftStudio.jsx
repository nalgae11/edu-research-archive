import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Lock,
  PenSquare,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react'

const CATEGORIES = ['아이디어 메모', '칼럼 초고', '수업안 구상', '학회 발표']
const STATUSES = ['구상 중', '작성 중', '검토 완료']

function formatNow() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

export default function DraftStudio({
  drafts,
  isAdmin,
  onSwitchToAdmin,
  onCreateDraft,
  onUpdateDraft,
  onDeleteDraft,
}) {
  const [selectedId, setSelectedId] = useState(() => drafts[0]?.id ?? null)
  const [categoryFilter, setCategoryFilter] = useState('전체')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const filteredDrafts = useMemo(() => {
    if (categoryFilter === '전체') return drafts
    return drafts.filter((d) => d.category === categoryFilter)
  }, [drafts, categoryFilter])

  const activeDraft = useMemo(() => {
    return (
      drafts.find((d) => d.id === selectedId) ??
      filteredDrafts[0] ??
      drafts[0] ??
      null
    )
  }, [drafts, filteredDrafts, selectedId])

  if (!isAdmin) {
    return (
      <section className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-xs space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
          콘텐츠 초고 · 아이디어 공간은 관리자 전용입니다
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          현재 <strong>방문자 보기 모드</strong>가 켜져 있어 작성 중인 칼럼 초고와
          수업 아이디어 메모가 표시되지 않습니다. 교수님께서 직접 글을 쓰거나
          수정하시려면 아래 버튼을 눌러 관리자 모드로 전환해 주세요.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onSwitchToAdmin}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162d4a] transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            관리자 모드로 전환하기
          </button>
        </div>
      </section>
    )
  }

  const handleNewDraft = () => {
    const newId = onCreateDraft({
      title: '제목 없는 새 아이디어 메모',
      category: categoryFilter === '전체' ? '아이디어 메모' : categoryFilter,
      status: '구상 중',
      tags: ['교육학'],
      updatedAt: formatNow(),
      content: '',
    })
    setSelectedId(newId)
    setConfirmDeleteId(null)
  }

  const handleFieldChange = (field, value) => {
    if (!activeDraft) return
    onUpdateDraft(activeDraft.id, {
      [field]: value,
      updatedAt: formatNow(),
    })
  }

  const handleTagsChange = (text) => {
    if (!activeDraft) return
    const parsed = text
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    onUpdateDraft(activeDraft.id, {
      tags: parsed,
      updatedAt: formatNow(),
    })
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              내 초고 · 아이디어 목록
            </h2>
            <p className="text-xs text-slate-500">
              입력하는 즉시 브라우저에 임시 저장됩니다
            </p>
          </div>
          <button
            type="button"
            onClick={handleNewDraft}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A5F] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#162d4a] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />새 초고 작성
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['전체', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
          {filteredDrafts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-200 p-6 text-center text-sm text-slate-500">
              이 분류에 작성된 초고가 없습니다.
              <br />
              오른쪽 위 <strong>새 초고 작성</strong>을 눌러 시작해 보세요.
            </div>
          ) : (
            filteredDrafts.map((draft) => {
              const isSelected = activeDraft?.id === draft.id
              return (
                <button
                  key={draft.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(draft.id)
                    setConfirmDeleteId(null)
                  }}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-[#1E3A5F] bg-sky-50/40 shadow-xs'
                      : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {draft.category}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        draft.status === '검토 완료'
                          ? 'bg-emerald-50 text-emerald-700'
                          : draft.status === '작성 중'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {draft.status}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-slate-900 line-clamp-2">
                    {draft.title || '제목 없는 초고'}
                  </p>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" />
                    <span>최근 수정: {draft.updatedAt}</span>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs">
        {!activeDraft ? (
          <div className="py-16 text-center space-y-3">
            <PenSquare className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-base font-semibold text-slate-700">
              선택된 초고가 없습니다.
            </p>
            <button
              type="button"
              onClick={handleNewDraft}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162d4a] cursor-pointer"
            >
              <Plus className="h-4 w-4" />첫 아이디어 작성하기
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>브라우저 임시 저장됨 · {activeDraft.updatedAt}</span>
              </div>

              {confirmDeleteId === activeDraft.id ? (
                <div className="flex items-center gap-2 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200">
                  <span className="text-xs text-rose-800 font-medium">
                    정말 삭제할까요?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const remaining = drafts.filter(
                        (d) => d.id !== activeDraft.id
                      )
                      onDeleteDraft(activeDraft.id)
                      setSelectedId(remaining[0]?.id ?? null)
                      setConfirmDeleteId(null)
                    }}
                    className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                  >
                    삭제
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="text-xs text-slate-600 hover:underline cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeDraft.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />이 초고 삭제
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                제목
              </label>
              <input
                type="text"
                value={activeDraft.title}
                onChange={(e) => handleFieldChange('title', e.target.value)}
                placeholder="칼럼 제목이나 수업 아이디어 제목을 입력하세요"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-base font-bold text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  분류
                </label>
                <select
                  value={activeDraft.category}
                  onChange={(e) =>
                    handleFieldChange('category', e.target.value)
                  }
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-slate-800 focus:border-[#1E3A5F] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  진행 상태
                </label>
                <select
                  value={activeDraft.status}
                  onChange={(e) => handleFieldChange('status', e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-slate-800 focus:border-[#1E3A5F] focus:outline-none"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  태그 (쉼표 구분)
                </label>
                <input
                  type="text"
                  value={activeDraft.tags.join(', ')}
                  onChange={(e) => handleTagsChange(e.target.value)}
                  placeholder="AI 교육, 수업 설계"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-slate-800 focus:border-[#1E3A5F] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-600">
                  초고 본문 / 연구 메모
                </label>
                <span className="text-xs text-slate-400">
                  {activeDraft.content.length}자
                </span>
              </div>
              <textarea
                rows={12}
                value={activeDraft.content}
                onChange={(e) => handleFieldChange('content', e.target.value)}
                placeholder="수업 아이디어, 논문 서론 구상, 세미나 토론 질문 등을 자유롭게 적어보세요. 적는 즉시 자동으로 임시 저장됩니다."
                className="w-full rounded-xl border border-stone-200 p-3.5 text-sm text-slate-800 leading-relaxed focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

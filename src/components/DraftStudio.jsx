import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  LogIn,
  PenSquare,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { ADMIN_EMAIL } from '../firebase.js'
import AiDraftGenerator from './AiDraftGenerator.jsx'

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
  researchItems = [],
  geminiKey,
  onOpenGeminiSettings,
  loading,
  error,
  user,
  isAuthorizedAdmin,
  previewVisitorMode,
  onLogin,
  onExitPreviewMode,
  onCreateDraft,
  onUpdateDraft,
  onDeleteDraft,
  onSeedSamples,
  seeding,
}) {
  const isAdmin = isAuthorizedAdmin && !previewVisitorMode
  const [selectedId, setSelectedId] = useState(null)
  const [categoryFilter, setCategoryFilter] = useState('전체')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const [localForm, setLocalForm] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const saveTimerRef = useRef(null)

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

  useEffect(() => {
    if (!activeDraft) {
      setLocalForm(null)
      setDirty(false)
      return
    }
    setLocalForm({
      id: activeDraft.id,
      title: activeDraft.title || '',
      category: activeDraft.category || '아이디어 메모',
      status: activeDraft.status || '구상 중',
      tagsText: (activeDraft.tags || []).join(', '),
      content: activeDraft.content || '',
      updatedAt: activeDraft.updatedAt || formatNow(),
    })
    setDirty(false)
    setSaveError('')
  }, [activeDraft?.id])

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  const persistDraft = async (draftToSave) => {
    if (!draftToSave) return
    setSaving(true)
    setSaveError('')
    try {
      const tags = draftToSave.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const updatedAt = formatNow()
      await onUpdateDraft(draftToSave.id, {
        title: draftToSave.title,
        category: draftToSave.category,
        status: draftToSave.status,
        tags,
        content: draftToSave.content,
        updatedAt,
      })
      setLocalForm((prev) =>
        prev && prev.id === draftToSave.id ? { ...prev, updatedAt } : prev
      )
      setDirty(false)
    } catch (err) {
      setSaveError(
        err?.message || 'Firestore 저장 중 오류가 발생했습니다.'
      )
    } finally {
      setSaving(false)
    }
  }

  const updateLocalField = (field, value) => {
    setLocalForm((prev) => {
      if (!prev) return prev
      const next = { ...prev, [field]: value }
      setDirty(true)
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        persistDraft(next)
      }, 700)
      return next
    })
  }

  if (!isAdmin) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-xs space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-[#0B1A2E] mx-auto border border-slate-300">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-[#0B1A2E]">
          콘텐츠 초고 · 아이디어 공간은 관리자 전용입니다
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          {isAuthorizedAdmin && previewVisitorMode
            ? '현재 방문자 미리보기 중이므로 비공개 초고와 아이디어 메모가 숨겨져 있습니다.'
            : user
            ? `현재 ${user.email} 계정으로 로그인되어 있습니다. 초고 작성과 열람은 관리자(${ADMIN_EMAIL}) 계정만 가능합니다.`
            : `작성 중인 칼럼 초고와 수업 아이디어는 방문자에게 공개되지 않습니다. 교수님 구글 계정(${ADMIN_EMAIL})으로 로그인해 편집하세요.`}
        </p>
        <div className="pt-2">
          {isAuthorizedAdmin && previewVisitorMode ? (
            <button
              type="button"
              onClick={onExitPreviewMode}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3B66] transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              관리자 편집 모드로 돌아가기
            </button>
          ) : !user ? (
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3B66] transition-colors cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              Google로 관리자 로그인하기
            </button>
          ) : null}
        </div>
      </section>
    )
  }

  const handleNewDraft = async () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    const newId = await onCreateDraft({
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

  const handleAiSaved = (newId) => {
    if (dirty && localForm) {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      persistDraft(localForm)
    }
    setCategoryFilter('전체')
    setSelectedId(newId)
    setConfirmDeleteId(null)
  }

  return (
    <section className="space-y-4">
      <AiDraftGenerator
        researchItems={researchItems}
        geminiKey={geminiKey}
        onOpenGeminiSettings={onOpenGeminiSettings}
        onCreateDraft={onCreateDraft}
        onSaved={handleAiSaved}
      />

      {error && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">초고 데이터를 불러오지 못했습니다</p>
            <p className="text-xs text-rose-800 mt-1">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0B1A2E]">
                내 초고 · 아이디어 목록
              </h2>
              <p className="text-xs text-[#1E3A5F]">
                Firestore 클라우드에 안전하게 저장됩니다
              </p>
            </div>
            <button
              type="button"
              onClick={handleNewDraft}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1B3B66] transition-colors cursor-pointer"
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
                    ? 'bg-[#0F2A4A] text-white'
                    : 'bg-slate-50 text-[#0F2A4A] hover:bg-slate-200 border border-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-600">
                <Loader2 className="h-6 w-6 animate-spin text-[#0B1A2E] mx-auto mb-2" />
                불러오는 중...
              </div>
            ) : filteredDrafts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600 space-y-3">
                <p>
                  이 분류에 작성된 초고가 없습니다.
                  <br />위 <strong>새 초고 작성</strong>을 눌러 시작해 보세요.
                </p>
                {drafts.length === 0 && (
                  <button
                    type="button"
                    onClick={onSeedSamples}
                    disabled={seeding}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B3B66] cursor-pointer disabled:opacity-50"
                  >
                    {seeding ? '채우는 중...' : '샘플 초고 채우기'}
                  </button>
                )}
              </div>
            ) : (
              filteredDrafts.map((draft) => {
                const isSelected = activeDraft?.id === draft.id
                return (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => {
                      if (dirty && localForm) {
                        if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
                        persistDraft(localForm)
                      }
                      setSelectedId(draft.id)
                      setConfirmDeleteId(null)
                    }}
                    className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-[#0F2A4A] bg-[#0F2A4A]/[0.06] shadow-xs'
                        : 'border-slate-200 hover:border-slate-400 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-[#0B1A2E]">
                        {draft.category}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          draft.status === '검토 완료'
                            ? 'bg-[#0F2A4A] text-white'
                            : draft.status === '작성 중'
                            ? 'bg-slate-100 text-[#0F2A4A]'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {draft.status}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-[#0B1A2E] line-clamp-2">
                      {draft.title || '제목 없는 초고'}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                      <Clock className="h-3 w-3" />
                      <span>최근 수정: {draft.updatedAt}</span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
          {!localForm ? (
            <div className="py-16 text-center space-y-3">
              <PenSquare className="h-10 w-10 text-[#1E3A5F] mx-auto" />
              <p className="text-base font-semibold text-[#0B1A2E]">
                선택된 초고가 없습니다.
              </p>
              <button
                type="button"
                onClick={handleNewDraft}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B3B66] cursor-pointer"
              >
                <Plus className="h-4 w-4" />첫 아이디어 작성하기
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  {saving ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B1A2E] bg-slate-50 px-2.5 py-1 rounded-full border border-slate-300">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Firestore 저장 중...
                    </span>
                  ) : dirty ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F2A4A] bg-slate-50 px-2.5 py-1 rounded-full border border-slate-300">
                      자동 저장 대기 중...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F2A4A] bg-slate-50 px-2.5 py-1 rounded-full border border-slate-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1E3A5F]" />
                      Firestore 저장됨 · {localForm.updatedAt}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
                      persistDraft(localForm)
                    }}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F2A4A] text-xs font-semibold text-white hover:bg-[#1B3B66] cursor-pointer disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    지금 저장
                  </button>

                  {confirmDeleteId === localForm.id ? (
                    <div className="flex items-center gap-2 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-300">
                      <span className="text-xs text-rose-800 font-medium">
                        정말 삭제할까요?
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (saveTimerRef.current) {
                            clearTimeout(saveTimerRef.current)
                          }
                          const remaining = drafts.filter(
                            (d) => d.id !== localForm.id
                          )
                          await onDeleteDraft(localForm.id)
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
                        className="text-xs text-slate-700 hover:underline cursor-pointer"
                      >
                        취소
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(localForm.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      삭제
                    </button>
                  )}
                </div>
              </div>

              {saveError && (
                <div className="rounded-xl bg-rose-50 border border-rose-300 px-3.5 py-2 text-xs text-rose-800">
                  {saveError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#0B1A2E] mb-1">
                  제목
                </label>
                <input
                  type="text"
                  value={localForm.title}
                  onChange={(e) => updateLocalField('title', e.target.value)}
                  placeholder="칼럼 제목이나 수업 아이디어 제목을 입력하세요"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-bold text-[#0B1A2E] focus:border-[#0F2A4A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1A2E] mb-1">
                    분류
                  </label>
                  <select
                    value={localForm.category}
                    onChange={(e) =>
                      updateLocalField('category', e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1A2E] mb-1">
                    진행 상태
                  </label>
                  <select
                    value={localForm.status}
                    onChange={(e) => updateLocalField('status', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1A2E] mb-1">
                    태그 (쉼표 구분)
                  </label>
                  <input
                    type="text"
                    value={localForm.tagsText}
                    onChange={(e) =>
                      updateLocalField('tagsText', e.target.value)
                    }
                    placeholder="AI 교육, 수업 설계"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#0B1A2E]">
                    초고 본문 / 연구 메모
                  </label>
                  <span className="text-xs text-[#1E3A5F]">
                    {localForm.content.length}자
                  </span>
                </div>
                <textarea
                  rows={12}
                  value={localForm.content}
                  onChange={(e) => updateLocalField('content', e.target.value)}
                  placeholder="수업 아이디어, 논문 서론 구상, 세미나 토론 질문 등을 자유롭게 적어보세요. 작성 후 잠시 멈추면 Firestore에 자동 저장됩니다."
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 leading-relaxed focus:border-[#0F2A4A] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

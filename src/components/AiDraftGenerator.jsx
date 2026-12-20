import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Loader2,
  Save,
  Sparkles,
} from 'lucide-react'
import { GEMINI_MODEL, GeminiError, generateWithGemini } from '../lib/gemini.js'

const OUTPUT_TYPES = [
  {
    value: 'idea',
    label: '콘텐츠 아이디어 5가지',
    category: '아이디어 메모',
    instruction:
      '이 자료를 바탕으로 블로그·칼럼·강의·SNS 등에 활용할 콘텐츠 아이디어 5가지를 제안하세요. 각 아이디어마다 제목, 핵심 메시지(2문장), 대상 독자, 활용 형식을 적으세요.',
  },
  {
    value: 'column',
    label: '칼럼 초고',
    category: '칼럼 초고',
    instruction:
      '교사·학부모·교육 관계자가 읽을 1,200자 내외의 교육 칼럼 초고를 작성하세요. 제목, 도입(문제 제기), 본문(연구 근거 2~3가지), 현장 시사점, 맺음말 순서로 구성하세요.',
  },
  {
    value: 'lesson',
    label: '수업안 구상',
    category: '수업안 구상',
    instruction:
      '대학 또는 교사 연수에서 쓸 90분 수업안을 구상하세요. 학습 목표, 도입-전개-정리 활동과 시간 배분, 토론 질문 3개, 평가 방법을 포함하세요.',
  },
  {
    value: 'talk',
    label: '학회 발표 개요',
    category: '학회 발표',
    instruction:
      '15분 학회 발표 개요를 작성하세요. 슬라이드 8~10장 기준으로 각 장의 제목과 핵심 내용을 bullet로 정리하고, 예상 질문 3개와 답변 방향도 덧붙이세요.',
  },
]

const SYSTEM_INSTRUCTION =
  '당신은 교육학 연구자를 돕는 한국어 콘텐츠 기획·집필 조수입니다. ' +
  '제공된 연구 정보에 근거해 작성하고, 자료에 없는 통계·인용·논문 제목을 지어내지 마세요. ' +
  '근거가 필요한 부분은 [확인 필요]로 표시하세요. 마크다운 제목(#)과 목록을 사용해 읽기 쉽게 작성하세요.'

function buildPrompt({ source, research, topic, outputType, extra }) {
  const lines = []
  if (source === 'research' && research) {
    lines.push('## 기반 연구 자료')
    lines.push(`- 제목: ${research.title || ''}`)
    if (research.authors) lines.push(`- 저자: ${research.authors}`)
    if (research.venue) lines.push(`- 게재처: ${research.venue}`)
    if (research.year) lines.push(`- 연도: ${research.year}`)
    if (research.type) lines.push(`- 유형: ${research.type}`)
    if (research.tags?.length) lines.push(`- 키워드: ${research.tags.join(', ')}`)
    lines.push(`- 요약: ${research.summary || ''}`)
  } else {
    lines.push('## 주제')
    lines.push(topic.trim())
  }
  lines.push('', '## 작성 요청', outputType.instruction)
  if (extra.trim()) lines.push('', '## 추가 요청', extra.trim())
  return lines.join('\n')
}

function formatNow() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

function guessTitle(text, fallback) {
  const firstHeading = text
    .split('\n')
    .map((l) => l.trim())
    .find((l) => /^#{1,3}\s+/.test(l))
  const title = firstHeading ? firstHeading.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '') : ''
  return (title || fallback).slice(0, 80)
}

export default function AiDraftGenerator({
  researchItems,
  geminiKey,
  onOpenGeminiSettings,
  onCreateDraft,
  onSaved,
}) {
  const [expanded, setExpanded] = useState(true)
  const [source, setSource] = useState(researchItems.length ? 'research' : 'topic')
  const [researchId, setResearchId] = useState('')
  const [topic, setTopic] = useState('')
  const [outputValue, setOutputValue] = useState('idea')
  const [extra, setExtra] = useState('')

  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState('')
  const [truncated, setTruncated] = useState(false)
  const [error, setError] = useState(null)
  const [showDetail, setShowDetail] = useState(false)

  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState(null)

  const outputType = OUTPUT_TYPES.find((o) => o.value === outputValue)
  const selectedResearch =
    researchItems.find((r) => r.id === researchId) ?? researchItems[0] ?? null
  const canGenerate =
    !generating &&
    (source === 'research' ? Boolean(selectedResearch) : topic.trim().length > 0)

  const handleGenerate = async () => {
    if (!canGenerate) return
    setGenerating(true)
    setError(null)
    setShowDetail(false)
    setSaveMessage(null)
    try {
      const { text, truncated: cut } = await generateWithGemini({
        apiKey: geminiKey,
        systemInstruction: SYSTEM_INSTRUCTION,
        prompt: buildPrompt({
          source,
          research: selectedResearch,
          topic,
          outputType,
          extra,
        }),
      })
      setResult(text)
      setTruncated(cut)
    } catch (err) {
      setError(
        err instanceof GeminiError
          ? err
          : new GeminiError({
              title: '알 수 없는 오류가 발생했어요',
              cause: '예상하지 못한 문제로 생성이 중단되었습니다.',
              fixes: ['페이지를 새로고침한 뒤 다시 시도하세요.'],
              detail: err?.message,
            })
      )
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!result.trim() || saving) return
    setSaving(true)
    setSaveMessage(null)
    try {
      const baseTags =
        source === 'research' && selectedResearch?.tags?.length
          ? selectedResearch.tags
          : ['교육학']
      const fallbackTitle =
        source === 'research'
          ? `[AI] ${selectedResearch?.title || ''} - ${outputType.label}`
          : `[AI] ${topic.trim()} - ${outputType.label}`
      const newId = await onCreateDraft({
        title: guessTitle(result, fallbackTitle),
        category: outputType.category,
        status: '구상 중',
        tags: [...new Set([...baseTags, 'AI 생성'])],
        updatedAt: formatNow(),
        content: result.trim(),
        aiGenerated: true,
        aiModel: GEMINI_MODEL,
        sourceResearchId: source === 'research' ? selectedResearch?.id ?? null : null,
      })
      setSaveMessage({
        type: 'success',
        text: '초고 목록에 저장했습니다. 아래 편집기에서 바로 다듬을 수 있어요.',
      })
      onSaved?.(newId)
    } catch (err) {
      setSaveMessage({
        type: 'error',
        text:
          err?.code === 'permission-denied'
            ? '저장 권한이 없습니다. 관리자 계정으로 로그인되어 있는지 확인하고, 페이지를 새로고침한 뒤 다시 저장해 주세요.'
            : `Firestore 저장 중 오류가 발생했습니다. 인터넷 연결을 확인한 뒤 다시 눌러 주세요. (${err?.message || '알 수 없는 오류'})`,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 cursor-pointer text-left"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F2A4A] to-[#24518A] text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#0B1A2E]">AI 초고 · 아이디어 생성</h2>
            <p className="text-xs text-[#1E3A5F]">
              연구 자료나 주제를 고르면 Gemini({GEMINI_MODEL})가 초안을 만들어 드려요
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-5 w-5 text-slate-600" />
        ) : (
          <ChevronDown className="h-5 w-5 text-slate-600" />
        )}
      </button>

      {expanded && (
        <div className="px-4 sm:px-5 pb-5 space-y-4 border-t border-slate-200 pt-4">
          {!geminiKey && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-amber-700" />
                먼저 Gemini API 키를 저장해야 AI 생성을 사용할 수 있어요.
              </span>
              <button
                type="button"
                onClick={onOpenGeminiSettings}
                className="rounded-lg bg-[#0F2A4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B3B66] cursor-pointer"
              >
                키 설정 열기
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0B1A2E]">1. 무엇을 바탕으로 만들까요?</p>
              <div className="inline-flex rounded-xl bg-slate-50 p-1 border border-slate-300">
                {[
                  { v: 'research', l: '내 연구 자료' },
                  { v: 'topic', l: '직접 주제 입력' },
                ].map(({ v, l }) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSource(v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      source === v ? 'bg-[#0F2A4A] text-white' : 'text-slate-700 hover:text-[#0B1A2E]'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {source === 'research' ? (
                researchItems.length ? (
                  <select
                    value={selectedResearch?.id || ''}
                    onChange={(e) => setResearchId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
                  >
                    {researchItems.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.year ? `(${r.year}) ` : ''}
                        {r.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-slate-600">
                    등록된 연구 자료가 없습니다. "직접 주제 입력"을 사용해 주세요.
                  </p>
                )
              ) : (
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="예: 생성형 AI 시대의 과정 중심 평가"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
                />
              )}
              {source === 'research' && selectedResearch?.summary && (
                <p className="text-[11px] text-slate-600 line-clamp-3">{selectedResearch.summary}</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0B1A2E]">2. 어떤 결과물이 필요하세요?</p>
              <select
                value={outputValue}
                onChange={(e) => setOutputValue(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
              >
                {OUTPUT_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                placeholder="(선택) 추가 요청: 예) 중학교 교사 대상으로, 친근한 말투로"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2A4A] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3B66] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                AI가 작성 중입니다... (10~30초)
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {result ? '다시 생성하기' : 'AI로 생성하기'}
              </>
            )}
          </button>

          {error && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 space-y-2">
              <p className="font-bold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700" />
                {error.title}
              </p>
              <p>
                <span className="font-semibold">원인: </span>
                {error.cause}
              </p>
              <div>
                <p className="font-semibold">이렇게 해 보세요:</p>
                <ol className="list-decimal pl-5 space-y-0.5">
                  {error.fixes?.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ol>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                {(error.title.includes('키') || error.title.includes('권한')) && (
                  <button
                    type="button"
                    onClick={onOpenGeminiSettings}
                    className="text-xs font-semibold text-[#0B1A2E] underline cursor-pointer"
                  >
                    키 설정 열기
                  </button>
                )}
                {error.detail && (
                  <button
                    type="button"
                    onClick={() => setShowDetail((v) => !v)}
                    className="text-xs text-rose-700 underline cursor-pointer"
                  >
                    {showDetail ? '기술 정보 숨기기' : '기술 정보 보기'}
                  </button>
                )}
              </div>
              {showDetail && error.detail && (
                <pre className="text-[11px] whitespace-pre-wrap break-all bg-white rounded-lg p-2 border border-rose-200">
                  {error.detail}
                </pre>
              )}
            </div>
          )}

          {result && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0B1A2E]">
                  3. 생성 결과 (저장 전에 자유롭게 고칠 수 있어요)
                </p>
                <span className="text-xs text-[#1E3A5F]">{result.length}자</span>
              </div>
              {truncated && (
                <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1.5">
                  글이 길어서 끝부분이 잘렸을 수 있어요. 필요하면 추가 요청에 "더 짧게"라고 적고 다시 생성해 보세요.
                </p>
              )}
              <textarea
                rows={14}
                value={result}
                onChange={(e) => setResult(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 leading-relaxed focus:border-[#0F2A4A] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !result.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Firestore 초고로 저장
                </button>
                <span className="text-xs text-slate-600">
                  분류: {outputType.category} · 태그에 "AI 생성"이 붙어요
                </span>
              </div>
              {saveMessage && (
                <p
                  className={`rounded-xl px-3.5 py-2 text-xs flex items-center gap-1.5 ${
                    saveMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                      : 'bg-rose-50 text-rose-800 border border-rose-300'
                  }`}
                >
                  {saveMessage.type === 'success' && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                  )}
                  {saveMessage.text}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

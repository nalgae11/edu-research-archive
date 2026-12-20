import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react'
import useGeminiKey from '../hooks/useGeminiKey.js'
import {
  GEMINI_MODEL,
  maskKey,
  removeGeminiKey,
  saveGeminiKey,
} from '../lib/gemini.js'

export default function GeminiKeyModal({ open, onClose }) {
  const storedKey = useGeminiKey()
  const [input, setInput] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [message, setMessage] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setInput('')
    setShowKey(false)
    setMessage(null)
    setConfirmDelete(false)
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const handleSave = () => {
    const trimmed = input.trim()
    if (!trimmed) {
      setMessage({ type: 'error', text: '키를 붙여 넣은 뒤 저장을 눌러 주세요.' })
      return
    }
    if (/\s/.test(trimmed) || trimmed.length < 20) {
      setMessage({
        type: 'error',
        text: '키 형식이 올바르지 않아 보여요. 공백 없이 전체를 복사했는지 확인해 주세요.',
      })
      return
    }
    try {
      saveGeminiKey(trimmed)
      setInput('')
      setShowKey(false)
      setMessage({ type: 'success', text: '이 브라우저에 키를 저장했습니다.' })
    } catch {
      setMessage({
        type: 'error',
        text: '브라우저 저장소에 저장하지 못했습니다. 시크릿(비공개) 창이라면 일반 창에서 다시 시도해 주세요.',
      })
    }
  }

  const handleDelete = () => {
    removeGeminiKey()
    setConfirmDelete(false)
    setMessage({ type: 'success', text: '저장된 키를 이 브라우저에서 삭제했습니다.' })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1A2E]/50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gemini-key-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 border border-slate-300 text-[#0B1A2E]">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 id="gemini-key-title" className="text-base font-bold text-[#0B1A2E]">
                Gemini API 키 설정
              </h2>
              <p className="text-xs text-[#1E3A5F]">사용 모델: {GEMINI_MODEL}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className={`rounded-xl border px-3.5 py-3 text-sm flex items-center gap-2 ${
            storedKey
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          {storedKey ? (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                <strong>저장됨</strong> · <code className="text-xs">{maskKey(storedKey)}</code>
              </span>
            </>
          ) : (
            <>
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>저장된 키 없음</strong> · AI 생성 기능을 쓰려면 키를 저장하세요.
              </span>
            </>
          )}
        </div>

        <div>
          <label htmlFor="gemini-key-input" className="block text-xs font-semibold text-[#0B1A2E] mb-1">
            {storedKey ? '새 키로 바꾸기' : 'API 키 붙여 넣기'}
          </label>
          <div className="flex gap-2">
            <input
              id="gemini-key-input"
              type={showKey ? 'text' : 'password'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              placeholder="AIza로 시작하는 키를 붙여 넣으세요"
              autoComplete="off"
              spellCheck={false}
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#0F2A4A] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="rounded-xl border border-slate-300 px-2.5 text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label={showKey ? '키 숨기기' : '키 보기'}
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {message && (
          <p
            className={`rounded-xl px-3.5 py-2 text-xs ${
              message.type === 'success'
                ? 'bg-slate-50 text-[#0B1A2E] border border-slate-300'
                : 'bg-rose-50 text-rose-800 border border-rose-300'
            }`}
          >
            {message.text}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {storedKey ? (
            confirmDelete ? (
              <div className="flex items-center gap-2 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-300">
                <span className="text-xs text-rose-800 font-medium">정말 삭제할까요?</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                >
                  삭제
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-slate-700 hover:underline cursor-pointer"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                저장된 키 삭제
              </button>
            )
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B3B66] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            저장
          </button>
        </div>

        <ul className="text-[11px] text-slate-600 leading-relaxed list-disc pl-4 space-y-0.5">
          <li>키는 지금 사용하는 <strong>이 브라우저 안에만</strong> 저장되며, 서버·GitHub·Firestore로 보내지지 않습니다.</li>
          <li>다른 컴퓨터나 다른 브라우저에서는 키를 한 번 더 저장해야 합니다.</li>
          <li>공용 PC에서는 사용 후 반드시 "저장된 키 삭제"를 눌러 주세요.</li>
        </ul>
      </div>
    </div>
  )
}

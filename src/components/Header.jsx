import {
  AlertCircle,
  BookOpen,
  Eye,
  KeyRound,
  LogIn,
  LogOut,
  Megaphone,
  PenSquare,
  ShieldCheck,
} from 'lucide-react'
import { ADMIN_EMAIL } from '../firebase.js'

export default function Header({
  user,
  isAuthorizedAdmin,
  previewVisitorMode,
  onTogglePreviewVisitorMode,
  onLogin,
  onLogout,
  authLoading,
  authError,
  activeTab,
  onTabChange,
  researchCount,
  draftCount,
  postCount,
  hasGeminiKey,
  onOpenGeminiSettings,
}) {
  const isEffectiveAdmin = isAuthorizedAdmin && !previewVisitorMode

  return (
    <header className="border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-20 shadow-[0_1px_12px_rgba(15,42,74,0.04)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F2A4A] to-[#24518A] text-white shadow-sm">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-[#0B1A2E] tracking-tight">
                  Kang&apos;s Research Lab
                </h1>
                <p className="text-xs sm:text-sm text-[#1E3A5F]">
                  Hyounju Kang · Firebase 실시간 연구 아카이브
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAuthorizedAdmin && (
              <div
                className="inline-flex rounded-xl bg-slate-50 p-1 border border-slate-300"
                role="group"
                aria-label="보기 모드 전환"
              >
                <button
                  type="button"
                  onClick={() => onTogglePreviewVisitorMode(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                    previewVisitorMode
                      ? 'bg-white text-[#0B1A2E] shadow-sm'
                      : 'text-slate-700 hover:text-[#0B1A2E]'
                  }`}
                >
                  <Eye className="h-4 w-4 text-[#1E3A5F]" />
                  방문자 미리보기
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePreviewVisitorMode(false)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                    !previewVisitorMode
                      ? 'bg-[#0F2A4A] text-white shadow-sm'
                      : 'text-slate-700 hover:text-[#0B1A2E]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  관리자 편집
                </button>
              </div>
            )}

            {isEffectiveAdmin && (
              <button
                type="button"
                onClick={onOpenGeminiSettings}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-[#0B1A2E] hover:bg-slate-100 transition-colors cursor-pointer"
                title={hasGeminiKey ? 'Gemini API 키 저장됨' : 'Gemini API 키 미저장'}
              >
                <KeyRound className="h-4 w-4" />
                Gemini API 키 설정
                <span
                  className={`h-2 w-2 rounded-full ${
                    hasGeminiKey ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                  aria-label={hasGeminiKey ? '저장됨' : '미저장'}
                />
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden md:inline-block text-xs font-medium text-[#0B1A2E] bg-slate-50 border border-slate-300 px-2.5 py-1.5 rounded-lg">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  disabled={authLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-[#0B1A2E] hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  로그아웃
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onLogin}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1B3B66] transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                {authLoading ? '로그인 중...' : 'Google로 관리자 로그인'}
              </button>
            )}
          </div>
        </div>

        {authError && (
          <div className="mb-3 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2 border bg-rose-50 border-rose-300 text-rose-900">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-700" />
            <span>{authError}</span>
          </div>
        )}

        <div
          className={`mb-3 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border ${
            isEffectiveAdmin
              ? 'bg-slate-50 border-[#0F2A4A]/25 text-[#0B1A2E]'
              : user && !isAuthorizedAdmin
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-slate-50 border-slate-300 text-[#0F2A4A]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                isEffectiveAdmin
                  ? 'bg-[#0F2A4A] text-white'
                  : user && !isAuthorizedAdmin
                  ? 'bg-rose-100 text-rose-950'
                  : 'bg-[#0F2A4A]/10 text-[#0F2A4A]'
              }`}
            >
              {isEffectiveAdmin
                ? '관리자 모드 ON'
                : isAuthorizedAdmin && previewVisitorMode
                ? '방문자 미리보기 ON'
                : user
                ? '일반 계정 (열람 전용)'
                : '방문자 보기 모드'}
            </span>
            <span>
              {isEffectiveAdmin
                ? `관리자(${user.email}) 인증 완료 · 연구 자료와 비공개 초고를 Firestore에 실시간 저장할 수 있습니다.`
                : isAuthorizedAdmin && previewVisitorMode
                ? '수강생과 방문자에게 보이는 공개 화면을 미리보고 있습니다.'
                : user
                ? `현재 ${user.email} 계정으로 로그인되어 있습니다. 편집은 지정된 관리자(${ADMIN_EMAIL})만 가능합니다.`
                : '공개된 연구 자료를 자유롭게 검색하고 열람할 수 있습니다. (편집은 교수님 Google 로그인 필요)'}
            </span>
          </div>
        </div>

        <nav className="flex gap-2 -mb-px overflow-x-auto whitespace-nowrap" aria-label="주요 메뉴">
          <button
            type="button"
            onClick={() => onTabChange('archive')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'archive'
                ? 'border-[#0F2A4A] text-[#0B1A2E]'
                : 'border-transparent text-slate-600 hover:text-[#0B1A2E]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            연구 자료 목록
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#0B1A2E]">
              {researchCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('board')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'board'
                ? 'border-[#0F2A4A] text-[#0B1A2E]'
                : 'border-transparent text-slate-600 hover:text-[#0B1A2E]'
            }`}
          >
            <Megaphone className="h-4 w-4" />
            게시판
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#0B1A2E]">
              {postCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('drafts')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'drafts'
                ? 'border-[#0F2A4A] text-[#0B1A2E]'
                : 'border-transparent text-slate-600 hover:text-[#0B1A2E]'
            }`}
          >
            <PenSquare className="h-4 w-4" />
            콘텐츠 초고 · 아이디어
            {isAuthorizedAdmin && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#0B1A2E]">
                {draftCount}
              </span>
            )}
            {!isEffectiveAdmin && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-50 text-[#1E3A5F] font-normal border border-slate-300">
                관리자 전용
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  )
}

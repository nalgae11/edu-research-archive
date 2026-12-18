import { BookOpen, Eye, PenSquare, ShieldCheck } from 'lucide-react'

export default function Header({
  mode,
  onModeChange,
  activeTab,
  onTabChange,
  researchCount,
  draftCount,
}) {
  const isAdmin = mode === 'admin'

  return (
    <header className="border-b border-stone-200 bg-white/95 backdrop-blur sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A5F] text-white shadow-sm">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  교육학 연구 아카이브 & 콘텐츠 랩
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Hyounju Kang · 수업 및 연구 자료 큐레이션 공간
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-xl bg-stone-100 p-1 border border-stone-200"
              role="group"
              aria-label="보기 모드 전환"
            >
              <button
                type="button"
                onClick={() => onModeChange('visitor')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  !isAdmin
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="h-4 w-4 text-sky-700" />
                방문자 보기 모드
              </button>
              <button
                type="button"
                onClick={() => onModeChange('admin')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  isAdmin
                    ? 'bg-[#1E3A5F] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                관리자 모드
              </button>
            </div>
          </div>
        </div>

        <div
          className={`mb-3 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border ${
            isAdmin
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-sky-50 border-sky-200 text-sky-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                isAdmin
                  ? 'bg-amber-200/80 text-amber-950'
                  : 'bg-sky-200/80 text-sky-950'
              }`}
            >
              {isAdmin ? '관리자 모드 ON' : '방문자 보기 모드 ON'}
            </span>
            <span>
              {isAdmin
                ? '연구 자료 추가·수정·삭제 및 비공개 초고 편집이 가능합니다. (현재 브라우저에 임시 저장)'
                : '수강생과 방문자에게 보이는 공개 화면입니다. 편집 기능과 비공개 초고는 숨겨져 있습니다.'}
            </span>
          </div>
        </div>

        <nav className="flex gap-2 -mb-px" aria-label="주요 메뉴">
          <button
            type="button"
            onClick={() => onTabChange('archive')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'archive'
                ? 'border-[#1E3A5F] text-[#1E3A5F]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            연구 자료 목록
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              {researchCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('drafts')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'drafts'
                ? 'border-[#1E3A5F] text-[#1E3A5F]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <PenSquare className="h-4 w-4" />
            콘텐츠 초고 · 아이디어
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              {draftCount}
            </span>
            {!isAdmin && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-normal">
                관리자 전용
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  )
}

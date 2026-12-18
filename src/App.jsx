import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import Header from './components/Header.jsx'
import ResearchArchive from './components/ResearchArchive.jsx'
import DraftStudio from './components/DraftStudio.jsx'
import { INITIAL_DRAFTS, INITIAL_RESEARCH_ITEMS } from './data/sampleData.js'
import { useLocalStorage } from './hooks/useLocalStorage.js'

export default function App() {
  const [mode, setMode] = useLocalStorage('edu_archive_mode_v1', 'visitor')
  const [activeTab, setActiveTab] = useState('archive')

  const [researchItems, setResearchItems] = useLocalStorage(
    'edu_archive_research_v1',
    INITIAL_RESEARCH_ITEMS
  )
  const [drafts, setDrafts] = useLocalStorage(
    'edu_archive_drafts_v1',
    INITIAL_DRAFTS
  )

  const isAdmin = mode === 'admin'

  const visibleResearchCount = isAdmin
    ? researchItems.length
    : researchItems.filter((item) => item.published).length

  const handleAddResearch = (newItem) => {
    const id = `res-${Date.now()}`
    setResearchItems((prev) => [{ id, ...newItem }, ...prev])
  }

  const handleUpdateResearch = (id, updatedFields) => {
    setResearchItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updatedFields } : item))
    )
  }

  const handleDeleteResearch = (id) => {
    setResearchItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleCreateDraft = (newDraft) => {
    const id = `draft-${Date.now()}`
    setDrafts((prev) => [{ id, ...newDraft }, ...prev])
    return id
  }

  const handleUpdateDraft = (id, updatedFields) => {
    setDrafts((prev) =>
      prev.map((draft) =>
        draft.id === id ? { ...draft, ...updatedFields } : draft
      )
    )
  }

  const handleDeleteDraft = (id) => {
    setDrafts((prev) => prev.filter((draft) => draft.id !== id))
  }

  const handleResetSamples = () => {
    setResearchItems(INITIAL_RESEARCH_ITEMS)
    setDrafts(INITIAL_DRAFTS)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-slate-800">
      <Header
        mode={mode}
        onModeChange={setMode}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        researchCount={visibleResearchCount}
        draftCount={drafts.length}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'archive' ? (
          <ResearchArchive
            items={researchItems}
            isAdmin={isAdmin}
            onAddItem={handleAddResearch}
            onUpdateItem={handleUpdateResearch}
            onDeleteItem={handleDeleteResearch}
          />
        ) : (
          <DraftStudio
            drafts={drafts}
            isAdmin={isAdmin}
            onSwitchToAdmin={() => setMode('admin')}
            onCreateDraft={handleCreateDraft}
            onUpdateDraft={handleUpdateDraft}
            onDeleteDraft={handleDeleteDraft}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white/80 py-4 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            교육학 연구 아카이브 · 1~2교시 샘플 데이터 및 브라우저 임시 저장(localStorage) 버전
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={handleResetSamples}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              기본 샘플 데이터로 되돌리기
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}

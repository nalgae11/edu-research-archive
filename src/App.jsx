import { useCallback, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import Header from './components/Header.jsx'
import ResearchArchive from './components/ResearchArchive.jsx'
import DraftStudio from './components/DraftStudio.jsx'
import Board from './components/Board.jsx'
import GeminiKeyModal from './components/GeminiKeyModal.jsx'
import useGeminiKey from './hooks/useGeminiKey.js'
import { INITIAL_DRAFTS, INITIAL_RESEARCH_ITEMS } from './data/sampleData.js'
import {
  ADMIN_EMAIL,
  auth,
  db,
  isAdminUser,
  loginWithGoogle,
  logoutUser,
} from './firebase.js'

function sortResearchDocs(docs) {
  return [...docs].sort((a, b) => {
    const yearDiff = Number(b.year || 0) - Number(a.year || 0)
    if (yearDiff !== 0) return yearDiff
    const aTime = a.createdAt?.toMillis?.() ?? 0
    const bTime = b.createdAt?.toMillis?.() ?? 0
    return bTime - aTime
  })
}

function sortDraftDocs(docs) {
  return [...docs].sort((a, b) => {
    return (b.updatedAt || '').localeCompare(a.updatedAt || '')
  })
}

export default function App() {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  const [previewVisitorMode, setPreviewVisitorMode] = useState(false)
  const [activeTab, setActiveTab] = useState('archive')

  const [researchItems, setResearchItems] = useState([])
  const [researchLoading, setResearchLoading] = useState(true)
  const [researchError, setResearchError] = useState('')

  const [drafts, setDrafts] = useState([])
  const [draftsLoading, setDraftsLoading] = useState(false)
  const [draftsError, setDraftsError] = useState('')

  const [posts, setPosts] = useState([])
  const [postsLoading, setPostsLoading] = useState(true)
  const [postsError, setPostsError] = useState('')

  const [seeding, setSeeding] = useState(false)
  const [geminiModalOpen, setGeminiModalOpen] = useState(false)
  const geminiKey = useGeminiKey()
  const openGeminiModal = useCallback(() => setGeminiModalOpen(true), [])
  const closeGeminiModal = useCallback(() => setGeminiModalOpen(false), [])

  const isAuthorizedAdmin = isAdminUser(user)
  const isEffectiveAdmin = isAuthorizedAdmin && !previewVisitorMode

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setAuthReady(true)
      if (!isAdminUser(nextUser)) {
        setPreviewVisitorMode(false)
      }
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (!authReady) return

    setResearchLoading(true)
    setResearchError('')

    const researchRef = collection(db, 'researchItems')
    const researchQuery = isAuthorizedAdmin
      ? researchRef
      : query(researchRef, where('published', '==', true))

    const unsubscribe = onSnapshot(
      researchQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }))
        setResearchItems(sortResearchDocs(list))
        setResearchLoading(false)
      },
      (err) => {
        setResearchError(
          err?.message ||
            'Firestore 규칙을 확인해 주세요. (테스트 모드 만료 또는 권한 오류)'
        )
        setResearchLoading(false)
      }
    )

    return unsubscribe
  }, [authReady, isAuthorizedAdmin])

  useEffect(() => {
    if (!authReady) return
    if (!isAuthorizedAdmin) {
      setDrafts([])
      setDraftsLoading(false)
      setDraftsError('')
      return
    }

    setDraftsLoading(true)
    setDraftsError('')

    const unsubscribe = onSnapshot(
      collection(db, 'drafts'),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }))
        setDrafts(sortDraftDocs(list))
        setDraftsLoading(false)
      },
      (err) => {
        setDraftsError(
          err?.message || '초고 목록을 불러오는 중 권한 오류가 발생했습니다.'
        )
        setDraftsLoading(false)
      }
    )

    return unsubscribe
  }, [authReady, isAuthorizedAdmin])

  useEffect(() => {
    if (!authReady) return

    setPostsLoading(true)
    setPostsError('')

    const postsRef = collection(db, 'posts')
    const postsQuery = isAuthorizedAdmin
      ? postsRef
      : query(postsRef, where('published', '==', true))

    const unsubscribe = onSnapshot(
      postsQuery,
      (snapshot) => {
        setPosts(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setPostsLoading(false)
      },
      (err) => {
        setPostsError(
          err?.code === 'permission-denied'
            ? '게시판 읽기 권한이 없습니다. Firebase 콘솔의 Firestore 규칙에 게시판(posts) 규칙을 추가해 주세요.'
            : err?.message || '게시글을 불러오는 중 오류가 발생했습니다.'
        )
        setPostsLoading(false)
      }
    )

    return unsubscribe
  }, [authReady, isAuthorizedAdmin])

  const handleLogin = async () => {
    setAuthLoading(true)
    setAuthError('')
    try {
      await loginWithGoogle()
    } catch (err) {
      if (err?.code === 'auth/unauthorized-domain') {
        setAuthError(
          '현재 도메인이 Firebase 승인된 도메인에 등록되지 않았습니다. Firebase 콘솔 > Authentication > Settings > Authorized domains에 배포 주소를 추가해 주세요.'
        )
      } else if (err?.code === 'auth/popup-closed-by-user') {
        setAuthError('Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.')
      } else {
        setAuthError(err?.message || 'Google 로그인 중 오류가 발생했습니다.')
      }
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = async () => {
    setAuthLoading(true)
    setAuthError('')
    try {
      await logoutUser()
      setPreviewVisitorMode(false)
    } catch (err) {
      setAuthError(err?.message || '로그아웃 중 오류가 발생했습니다.')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleAddResearch = async (newItem) => {
    await addDoc(collection(db, 'researchItems'), {
      ...newItem,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  const handleUpdateResearch = async (id, updatedFields) => {
    await updateDoc(doc(db, 'researchItems', id), {
      ...updatedFields,
      updatedAt: serverTimestamp(),
    })
  }

  const handleDeleteResearch = async (id) => {
    await deleteDoc(doc(db, 'researchItems', id))
  }

  const handleCreateDraft = async (newDraft) => {
    const docRef = await addDoc(collection(db, 'drafts'), {
      ...newDraft,
      createdAt: serverTimestamp(),
    })
    return docRef.id
  }

  const handleUpdateDraft = async (id, updatedFields) => {
    await updateDoc(doc(db, 'drafts', id), updatedFields)
  }

  const handleDeleteDraft = async (id) => {
    await deleteDoc(doc(db, 'drafts', id))
  }

  const handleCreatePost = async (newPost) => {
    const docRef = await addDoc(collection(db, 'posts'), {
      ...newPost,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return docRef.id
  }

  const handleUpdatePost = async (id, updatedFields) => {
    await updateDoc(doc(db, 'posts', id), {
      ...updatedFields,
      updatedAt: serverTimestamp(),
    })
  }

  const handleDeletePost = async (id) => {
    await deleteDoc(doc(db, 'posts', id))
  }

  const handleSeedSamples = async () => {
    if (!isAuthorizedAdmin) return
    setSeeding(true)
    try {
      const batch = writeBatch(db)
      if (researchItems.length === 0) {
        INITIAL_RESEARCH_ITEMS.forEach(({ id: _ignored, ...item }) => {
          const ref = doc(collection(db, 'researchItems'))
          batch.set(ref, {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        })
      }
      if (drafts.length === 0) {
        INITIAL_DRAFTS.forEach(({ id: _ignored, ...draft }) => {
          const ref = doc(collection(db, 'drafts'))
          batch.set(ref, {
            ...draft,
            createdAt: serverTimestamp(),
          })
        })
      }
      await batch.commit()
    } catch (err) {
      setResearchError(
        err?.message ||
          '샘플 데이터를 Firestore에 저장하는 중 오류가 발생했습니다. 관리자 로그인 및 Firestore 규칙을 확인해 주세요.'
      )
    } finally {
      setSeeding(false)
    }
  }

  const visibleResearchCount = isEffectiveAdmin
    ? researchItems.length
    : researchItems.filter((item) => item.published).length

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1F3A] text-slate-100">
      <Header
        user={user}
        isAuthorizedAdmin={isAuthorizedAdmin}
        previewVisitorMode={previewVisitorMode}
        onTogglePreviewVisitorMode={setPreviewVisitorMode}
        onLogin={handleLogin}
        onLogout={handleLogout}
        authLoading={authLoading}
        authError={authError}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        researchCount={visibleResearchCount}
        draftCount={drafts.length}
        postCount={
          isEffectiveAdmin ? posts.length : posts.filter((p) => p.published).length
        }
        hasGeminiKey={Boolean(geminiKey)}
        onOpenGeminiSettings={openGeminiModal}
      />

      {isEffectiveAdmin && (
        <GeminiKeyModal
          open={geminiModalOpen}
          onClose={closeGeminiModal}
        />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'archive' ? (
          <ResearchArchive
            items={researchItems}
            isAdmin={isEffectiveAdmin}
            loading={researchLoading}
            error={researchError}
            onAddItem={handleAddResearch}
            onUpdateItem={handleUpdateResearch}
            onDeleteItem={handleDeleteResearch}
            onSeedSamples={handleSeedSamples}
            seeding={seeding}
          />
        ) : activeTab === 'board' ? (
          <Board
            posts={posts}
            isAdmin={isEffectiveAdmin}
            loading={postsLoading}
            error={postsError}
            onCreatePost={handleCreatePost}
            onUpdatePost={handleUpdatePost}
            onDeletePost={handleDeletePost}
          />
        ) : (
          <DraftStudio
            drafts={drafts}
            researchItems={researchItems}
            geminiKey={geminiKey}
            onOpenGeminiSettings={openGeminiModal}
            loading={draftsLoading}
            error={draftsError}
            user={user}
            isAuthorizedAdmin={isAuthorizedAdmin}
            previewVisitorMode={previewVisitorMode}
            onLogin={handleLogin}
            onExitPreviewMode={() => setPreviewVisitorMode(false)}
            onCreateDraft={handleCreateDraft}
            onUpdateDraft={handleUpdateDraft}
            onDeleteDraft={handleDeleteDraft}
            onSeedSamples={handleSeedSamples}
            seeding={seeding}
          />
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#0A1A31] py-4 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            Kang's Research Lab · Firebase Auth & Firestore(Spark 무료 요금제) · Gemini AI 초고 생성
          </p>
          <p>관리자 계정: {ADMIN_EMAIL}</p>
        </div>
      </footer>
    </div>
  )
}

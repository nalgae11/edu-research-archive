import { initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// =====================================================================
// [1] 관리자 구글 이메일 설정
// 아래 이메일로 로그인한 사용자만 연구 자료 및 초고를 추가/수정/삭제할 수 있습니다.
// =====================================================================
export const ADMIN_EMAIL = 'nalgae11@gmail.com'

// =====================================================================
// [2] Firebase 콘솔에서 복사한 웹 앱 설정 (firebaseConfig)
// .env 파일이나 Vercel 환경변수 없이 이 객체만 교체하면 바로 동작합니다.
// =====================================================================
const firebaseConfig = {
  apiKey: 'AIzaSyDN7AHp0MIxp2DGteZdeHmir6XjZRNC_HI',
  authDomain: 'kang-s-research.firebaseapp.com',
  projectId: 'kang-s-research',
  storageBucket: 'kang-s-research.firebasestorage.app',
  messagingSenderId: '57068650510',
  appId: '1:57068650510:web:fe6f388128ba4fbbbbfc5f',
  measurementId: 'G-0MQV60DBKK',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({
  prompt: 'select_account',
})

export function isAdminUser(user) {
  if (!user || !user.email) return false
  return user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
}

export async function loginWithGoogle() {
  return signInWithPopup(auth, googleProvider)
}

export async function logoutUser() {
  return signOut(auth)
}

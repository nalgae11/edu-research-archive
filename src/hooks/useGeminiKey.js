import { useEffect, useState } from 'react'
import { getStoredGeminiKey, subscribeGeminiKey } from '../lib/gemini.js'

// 브라우저 localStorage에 저장된 Gemini 키를 여러 컴포넌트가 함께 구독합니다.
export default function useGeminiKey() {
  const [apiKey, setApiKey] = useState(() => getStoredGeminiKey())

  useEffect(() => subscribeGeminiKey(setApiKey), [])

  return apiKey
}

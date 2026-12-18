// =====================================================================
// Gemini API 브라우저 직접 호출 모듈
// - API 키는 코드/설정파일/GitHub에 저장하지 않고, 사용자의 브라우저
//   localStorage에만 보관합니다. (아래 STORAGE_KEY는 '보관 위치 이름'일 뿐 키 값이 아닙니다.)
// - 서버/서버리스 함수 없이 프론트엔드에서 Google Generative Language API를 직접 호출합니다.
// =====================================================================

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'

const STORAGE_KEY = 'edu-archive.geminiApiKey'
const KEY_EVENT = 'gemini-key-changed'
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export function getStoredGeminiKey() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function saveGeminiKey(key) {
  window.localStorage.setItem(STORAGE_KEY, key.trim())
  window.dispatchEvent(new Event(KEY_EVENT))
}

export function removeGeminiKey() {
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new Event(KEY_EVENT))
}

export function subscribeGeminiKey(callback) {
  const handler = () => callback(getStoredGeminiKey())
  window.addEventListener(KEY_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(KEY_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}

export function maskKey(key) {
  if (!key) return ''
  if (key.length <= 8) return '••••'
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`
}

// 오류를 쉬운 한국어 안내(원인 + 해결 방법)로 변환하기 위한 오류 객체
export class GeminiError extends Error {
  constructor({ title, cause, fixes, detail }) {
    super(title)
    this.name = 'GeminiError'
    this.title = title
    this.cause = cause
    this.fixes = fixes
    this.detail = detail
  }
}

function buildHttpError(status, apiStatus, apiMessage) {
  const msg = (apiMessage || '').toLowerCase()
  const detail = [status, apiStatus, apiMessage].filter(Boolean).join(' · ')

  if (
    msg.includes('api key not valid') ||
    msg.includes('api_key_invalid') ||
    msg.includes('api key expired') ||
    (status === 400 && msg.includes('api key'))
  ) {
    return new GeminiError({
      title: 'API 키가 올바르지 않아요',
      cause: '저장된 Gemini API 키가 틀렸거나, 만료되었거나, 삭제된 키입니다.',
      fixes: [
        'Google AI Studio(aistudio.google.com)에서 "Get API key" 메뉴로 키를 다시 복사하세요.',
        '오른쪽 위 "Gemini API 키 설정" 버튼에서 기존 키를 삭제하고 새 키를 붙여 넣어 저장하세요.',
        '복사할 때 앞뒤에 공백이나 줄바꿈이 섞이지 않았는지 확인하세요.',
      ],
      detail,
    })
  }

  if (status === 429 || apiStatus === 'RESOURCE_EXHAUSTED') {
    return new GeminiError({
      title: '사용 한도(할당량)를 넘었어요',
      cause:
        '무료 사용량은 1분·하루 단위로 요청 횟수가 정해져 있는데, 그 한도를 넘었습니다.',
      fixes: [
        '1~2분 정도 기다린 뒤 다시 "AI로 생성하기"를 눌러 보세요.',
        '버튼을 여러 번 연속으로 누르지 마세요. 한 번 누르면 결과가 나올 때까지 기다려 주세요.',
        '하루 한도를 넘었다면 내일(태평양 시간 자정 이후) 다시 시도하세요.',
      ],
      detail,
    })
  }

  if (status === 403 || apiStatus === 'PERMISSION_DENIED') {
    return new GeminiError({
      title: '이 키로는 사용 권한이 없어요',
      cause:
        'API 키에 사이트 주소 제한이 걸려 있거나, 해당 Google 프로젝트에서 Gemini API가 꺼져 있습니다.',
      fixes: [
        'Google AI Studio에서 새 API 키를 만들어 다시 저장해 보세요.',
        '키에 "웹사이트 제한"을 걸었다면 지금 사이트 주소(예: ○○○.vercel.app)를 허용 목록에 추가하세요.',
      ],
      detail,
    })
  }

  if (status === 404 || apiStatus === 'NOT_FOUND') {
    return new GeminiError({
      title: 'AI 모델을 찾을 수 없어요',
      cause: `요청한 모델(${GEMINI_MODEL})을 이 키 또는 지역에서 사용할 수 없습니다.`,
      fixes: [
        'Google AI Studio에서 이 모델이 목록에 보이는지 확인하세요.',
        '잠시 후 다시 시도하고, 계속되면 개발 담당자에게 모델 이름 확인을 요청하세요.',
      ],
      detail,
    })
  }

  if (status >= 500) {
    return new GeminiError({
      title: 'Google AI 서버가 잠시 바빠요',
      cause: 'Gemini 서버 쪽이 일시적으로 혼잡하거나 점검 중입니다. 내 설정 문제는 아닙니다.',
      fixes: ['30초~1분 뒤에 다시 시도하세요.', '요청 내용을 조금 짧게 줄여서 시도해 보세요.'],
      detail,
    })
  }

  return new GeminiError({
    title: '요청을 처리하지 못했어요',
    cause: '보낸 내용 형식에 문제가 있거나 예상하지 못한 오류가 발생했습니다.',
    fixes: [
      '주제나 추가 요청 내용을 조금 바꾸거나 줄여서 다시 시도하세요.',
      '계속되면 아래 "기술 정보"를 개발 담당자에게 전달해 주세요.',
    ],
    detail,
  })
}

export async function generateWithGemini({ apiKey, systemInstruction, prompt }) {
  if (!apiKey) {
    throw new GeminiError({
      title: 'API 키가 아직 저장되지 않았어요',
      cause: 'AI 기능을 쓰려면 이 브라우저에 Gemini API 키를 먼저 저장해야 합니다.',
      fixes: [
        '화면 오른쪽 위 "Gemini API 키 설정" 버튼을 누르세요.',
        'Google AI Studio에서 복사한 키를 붙여 넣고 "저장"을 누르세요.',
      ],
    })
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new GeminiError({
      title: '인터넷 연결이 끊겨 있어요',
      cause: '현재 기기가 오프라인 상태라 Google AI 서버에 접속할 수 없습니다.',
      fixes: ['와이파이 또는 유선 인터넷 연결을 확인한 뒤 다시 시도하세요.'],
    })
  }

  let response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 4096 },
      }),
    })
  } catch (err) {
    throw new GeminiError({
      title: '네트워크 오류로 연결하지 못했어요',
      cause:
        'Google AI 서버까지 요청이 도달하지 못했습니다. 인터넷 연결, 회사·학교 방화벽, 광고 차단 확장 프로그램이 원인일 수 있습니다.',
      fixes: [
        '인터넷 연결 상태를 확인하고 페이지를 새로고침한 뒤 다시 시도하세요.',
        '광고 차단 확장 프로그램을 잠시 끄거나 다른 네트워크(휴대폰 핫스팟 등)에서 시도해 보세요.',
      ],
      detail: err?.message,
    })
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    throw buildHttpError(response.status, data?.error?.status, data?.error?.message)
  }

  if (data?.promptFeedback?.blockReason) {
    throw new GeminiError({
      title: 'AI 안전 필터에 걸렸어요',
      cause: '요청 문장 중 일부가 Google의 안전 기준에 걸려 답변이 차단되었습니다.',
      fixes: ['주제나 추가 요청 문장을 더 중립적인 표현으로 바꿔 다시 시도하세요.'],
      detail: data.promptFeedback.blockReason,
    })
  }

  const candidate = data?.candidates?.[0]
  const text = (candidate?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim()

  if (!text) {
    const reason = candidate?.finishReason
    throw new GeminiError({
      title: reason === 'SAFETY' ? 'AI 안전 필터에 걸렸어요' : 'AI가 빈 답변을 보냈어요',
      cause:
        reason === 'SAFETY'
          ? '생성된 내용이 안전 기준에 걸려 표시되지 않았습니다.'
          : '일시적인 문제로 답변 내용이 비어 있습니다.',
      fixes: ['요청 내용을 조금 바꿔 다시 "AI로 생성하기"를 눌러 보세요.'],
      detail: reason,
    })
  }

  return { text, truncated: candidate?.finishReason === 'MAX_TOKENS' }
}

import { apiClient } from '@/shared/api/client'

// 사진과 카드 정보를 보내 포토카드를 발행한다.
export function createPhotoCard(formData, { signal, isCurrentSession } = {}) {
  return apiClient('/me/photocards', {
    method: 'POST',
    body: formData,
    signal,
    isCurrentSession,
  })
}
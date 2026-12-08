import { Suspense } from 'react'
import GalleryView from '../../../features/gallery/components/GalleryView'

export default function MyGalleryPage() {
  return (
    <Suspense fallback={<p>마이갤러리를 불러오고 있어요.</p>}>
      <GalleryView />
    </Suspense>
  )
}

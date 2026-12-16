import { useEffect } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { WHATSAPP_NUMBER } from './Navbar'
import { resolveMediaUrl } from '../lib/mediaUtils'

export default function ProductVideoModal({ product, onClose }) {
  useEffect(() => {
    if (!product) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [product, onClose])

  if (!product || !product.video_url) return null

  const whatsappHref =
    `https://wa.me/${WHATSAPP_NUMBER}?text=` +
    encodeURIComponent(`¡Hola Era Select Store! Vi el video de "${product.name}" y quisiera consultar el precio.`)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-video-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-gold/25 bg-cream p-4 shadow-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose">
              {product.category}
            </span>
            <h3 id="product-video-title" className="font-serif text-xl font-bold text-ink">
              {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar video"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-white text-ink transition-colors hover:bg-peach active:scale-95"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl bg-black">
          <video
            key={product.video_url}
            src={resolveMediaUrl(product.video_url)}
            controls
            playsInline
            preload="metadata"
            className="max-h-[65vh] w-full object-contain"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">Video demostrativo del producto</p>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-slate px-5 py-2.5 text-sm font-bold text-white transition-[transform,background-color] duration-200 hover:bg-ink active:scale-[0.97]"
          >
            <MessageCircle size={16} /> Consultar por WhatsApp
          </a>
        </div>
      </div>
    </div>
  )
}

import { useRef, useState } from 'react'
import { MessageCircle, ArrowUpRight, ChevronLeft, ChevronRight, Play, RefreshCw } from 'lucide-react'
import { WHATSAPP_NUMBER } from './Navbar'
import ProductVideoModal from './ProductVideoModal'
import useReveal from '../hooks/useReveal'
import { CATEGORIES } from '../lib/supabase'
import { resolveMediaUrl } from '../lib/mediaUtils'

const orderLink = (name) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=` +
  encodeURIComponent(`¡Hola Era Select Store! Quisiera consultar el precio de: ${name}`)

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

function buildPages(items) {
  const available = items.filter((item) => item.available !== false)
  if (available.length === 0) return []

  const groups = []
  let current = []

  available.forEach((item) => {
    if (current.length > 0 && (item.featured || current.length >= 4)) {
      groups.push(current)
      current = []
    }
    current.push(item)
  })
  if (current.length > 0) groups.push(current)

  return groups.map((group) => {
    const featured = group.find((p) => p.featured) ?? group[0]
    return { featured, stack: group.filter((p) => p !== featured) }
  })
}

function FeaturedCard({ p, eager = false, onPlayVideo }) {
  const tagLabel = p.featured ? 'Destacado' : p.category

  return (
    <article className="group relative flex min-h-[24rem] flex-col justify-end overflow-hidden rounded-3xl bg-peach-deep">
      <img
        src={resolveMediaUrl(p.image_url)}
        alt={`${p.name} – ${p.category}`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/45 via-45% to-transparent" />

      {p.video_url && (
        <button
          type="button"
          onClick={() => onPlayVideo(p)}
          aria-label={`Ver video de ${p.name}`}
          className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-ink/75 px-3.5 py-2 text-xs font-bold text-white shadow-md backdrop-blur-md transition-[transform,background-color] duration-200 hover:bg-ink active:scale-95"
        >
          <Play size={13} className="fill-current" /> Ver video
        </button>
      )}

      <div className="relative p-6 md:p-8">
        <span className="inline-block rounded-full bg-cream px-3.5 py-1.5 text-sm font-bold text-slate">
          {tagLabel}
        </span>
        <h4 className="mt-3 font-serif text-3xl font-bold leading-tight text-white md:text-4xl">
          {p.name}
        </h4>
        {p.description && (
          <p className="mt-2 line-clamp-2 max-w-md text-sm text-white/85 sm:text-base">
            {p.description}
          </p>
        )}
        <a
          href={orderLink(p.name)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Consultar precio de ${p.name} por WhatsApp`}
          className="mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-cream px-5 py-2.5 text-sm font-bold text-slate transition-[transform,background-color] duration-200 ease-[var(--ease-snap)] hover:bg-white active:scale-[0.97] sm:text-base"
        >
          <MessageCircle size={18} />
          Consultar por WhatsApp <ArrowUpRight size={16} />
        </a>
      </div>
    </article>
  )
}

function RowCard({ p, onPlayVideo }) {
  return (
    <article className="group flex flex-1 items-center gap-3.5 rounded-3xl border border-gold/20 bg-white p-3.5 transition-colors duration-300 ease-out hover:bg-[#f4f0ea] sm:gap-5 sm:p-4">
      <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-2xl bg-peach sm:w-36">
        <img
          src={resolveMediaUrl(p.image_url)}
          alt={`${p.name} – ${p.category}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
        />
        {p.video_url && (
          <button
            type="button"
            onClick={() => onPlayVideo(p)}
            aria-label={`Ver video de ${p.name}`}
            className="absolute bottom-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-ink/80 text-white shadow-sm backdrop-blur-sm transition-transform hover:scale-105 active:scale-95"
          >
            <Play size={13} className="ml-0.5 fill-current" />
          </button>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <span className="text-sm font-bold text-slate">{p.category}</span>
        <h4 className="mt-0.5 text-lg font-bold leading-snug text-ink md:text-xl">{p.name}</h4>
        <p className="mt-1 text-[0.95rem] leading-relaxed text-ink">{p.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={orderLink(p.name)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Consultar precio de ${p.name} por WhatsApp`}
            className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border border-gold/25 bg-cream px-3 py-1.5 text-xs font-bold text-slate transition-[transform,background-color,color,border-color] duration-200 ease-[var(--ease-snap)] hover:border-slate hover:bg-slate hover:text-white active:scale-[0.97] sm:px-3.5 sm:text-sm"
          >
            Consultar por WhatsApp <ArrowUpRight size={14} />
          </a>
          {p.video_url && (
            <button
              type="button"
              onClick={() => onPlayVideo(p)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-rose/25 bg-blush/60 px-3 py-1.5 text-xs font-bold text-rose-deep transition-colors hover:bg-blush active:scale-[0.97] sm:text-sm"
            >
              <Play size={12} className="fill-current" /> Ver video
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

function PagerButton({ onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-full text-slate/70 transition-[transform,background-color,color] duration-300 ease-out hover:bg-white hover:text-slate active:scale-[0.92]"
    >
      {children}
    </button>
  )
}

function PageDots({ total, current, onSelect, category }) {
  return (
    <div className="flex items-center" role="group" aria-label={`Páginas de ${category}`}>
      {Array.from({ length: total }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(i)}
          aria-label={`Ir a la página ${i + 1} de ${total} en ${category}`}
          aria-current={i === current ? 'true' : undefined}
          className="group flex size-6 items-center justify-center"
        >
          <span
            className={`block size-2.5 rounded-full transition-[transform,background-color] duration-300 ease-out group-active:scale-90 ${
              i === current ? 'scale-125 bg-slate' : 'bg-slate/25 group-hover:bg-slate/50'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

function CategoryShowcase({ category, items, priority = false, onPlayVideo }) {
  const pages = buildPages(items)
  const [page, setPage] = useState(0)

  if (pages.length === 0) return null

  const safePage = Math.min(page, pages.length - 1)
  const current = pages[safePage]
  const multi = pages.length > 1
  const hasStack = current.stack.length > 0

  const go = (delta) => setPage((p) => (p + delta + pages.length) % pages.length)

  return (
    <div id={`productos-${slug(category)}`} data-reveal="0" className="scroll-mt-28">
      <h3 className="mb-6 font-serif text-2xl font-bold text-ink md:text-3xl">{category}</h3>

      <div
        key={`${category}-${safePage}`}
        className={`page-in grid gap-5 lg:min-h-[36rem] ${
          hasStack ? 'lg:grid-cols-[1.1fr_1fr]' : 'lg:grid-cols-1'
        }`}
      >
        <FeaturedCard
          p={current.featured}
          eager={priority && safePage === 0}
          onPlayVideo={onPlayVideo}
        />
        {hasStack && (
          <div className="flex flex-col gap-5">
            {current.stack.map((p) => (
              <RowCard key={p.id} p={p} onPlayVideo={onPlayVideo} />
            ))}
          </div>
        )}
      </div>

      {multi && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <PagerButton onClick={() => go(-1)} label={`Página anterior de ${category}`}>
            <ChevronLeft size={20} />
          </PagerButton>
          <PageDots total={pages.length} current={safePage} onSelect={setPage} category={category} />
          <PagerButton onClick={() => go(1)} label={`Página siguiente de ${category}`}>
            <ChevronRight size={20} />
          </PagerButton>
          <span className="sr-only" aria-live="polite">
            Página {safePage + 1} de {pages.length}
          </span>
        </div>
      )}
    </div>
  )
}

function ProductsSkeleton() {
  return (
    <div className="space-y-16" aria-label="Cargando productos">
      {[0, 1].map((section) => (
        <div key={section}>
          <div className="mb-6 h-8 w-36 animate-pulse rounded-full bg-peach-deep" />
          <div className="grid gap-5 lg:min-h-[34rem] lg:grid-cols-[1.1fr_1fr]">
            <div className="min-h-[24rem] animate-pulse rounded-3xl bg-peach-deep/80" />
            <div className="flex flex-col gap-5">
              {[0, 1, 2].map((card) => (
                <div
                  key={card}
                  className="flex flex-1 items-center gap-4 rounded-3xl border border-gold/15 bg-white/80 p-4"
                >
                  <div className="aspect-square w-24 shrink-0 animate-pulse rounded-2xl bg-peach-deep/70 sm:w-32" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-3.5 w-20 animate-pulse rounded-full bg-peach-deep" />
                    <div className="h-5 w-44 animate-pulse rounded-full bg-peach-deep" />
                    <div className="h-4 w-full max-w-xs animate-pulse rounded-full bg-peach/90" />
                    <div className="h-8 w-40 animate-pulse rounded-full bg-peach-deep/70" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Products({ products = [], loading = false, error = null, onRetry }) {
  const ref = useRef(null)
  const [activeVideoProduct, setActiveVideoProduct] = useState(null)

  useReveal(ref, loading ? 'loading' : `loaded-${products.length}`)

  return (
    <section ref={ref} id="productos" className="scroll-mt-24 bg-peach/50 py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div data-reveal="0" className="mb-16 max-w-2xl">
          <h2 className="font-serif text-4xl font-bold leading-tight text-ink md:text-5xl">
            Productos estrella
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">
            Piezas seleccionadas para hacer tu día más práctico, cómodo y especial.
          </p>
        </div>

        {loading ? (
          <ProductsSkeleton />
        ) : error ? (
          <div className="rounded-3xl border border-gold/25 bg-white p-8 text-center shadow-sm">
            <p className="text-lg font-semibold text-ink">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-ink"
              >
                <RefreshCw size={16} /> Reintentar
              </button>
            )}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-3xl border border-gold/25 bg-white p-8 text-center">
            <p className="text-lg font-semibold text-ink">
              Estamos preparando nuevos productos para este mes.
            </p>
          </div>
        ) : (
          <div className="space-y-20 md:space-y-28">
            {CATEGORIES.map((cat, i) => (
              <CategoryShowcase
                key={cat}
                priority={i === 0}
                category={cat}
                items={products.filter((p) => p.category === cat)}
                onPlayVideo={setActiveVideoProduct}
              />
            ))}
          </div>
        )}
      </div>

      <ProductVideoModal
        product={activeVideoProduct}
        onClose={() => setActiveVideoProduct(null)}
      />
    </section>
  )
}

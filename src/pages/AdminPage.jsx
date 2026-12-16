import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, ExternalLink, Film, Loader2, LogOut, Pencil, Plus } from 'lucide-react'
import AdminLogin from '../components/admin/AdminLogin'
import ProductFormModal from '../components/admin/ProductFormModal'
import { ADMIN_UID, CATEGORIES, isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolveMediaUrl } from '../lib/mediaUtils'

export default function AdminPage() {
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured || !supabase)
  const [session, setSession] = useState(null)
  const [authError, setAuthError] = useState('')

  const [catalogMonth, setCatalogMonth] = useState('Diciembre 2026')
  const [savingMonth, setSavingMonth] = useState(false)

  const [products, setProducts] = useState([])
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState('')

  const [activeCategory, setActiveCategory] = useState('Todos')
  const [togglingId, setTogglingId] = useState(null)
  const [modalState, setModalState] = useState({ open: false, product: null })

  const [toastMessage, setToastMessage] = useState('')
  const toastTimerRef = useRef(null)

  const showToast = useCallback((message) => {
    setToastMessage(message)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3500)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const currentSession = data?.session ?? null
      if (currentSession && currentSession.user?.id !== ADMIN_UID) {
        await supabase.auth.signOut()
        setSession(null)
        setAuthError('Esta cuenta no tiene permiso para administrar la tienda.')
      } else {
        setSession(currentSession)
      }
      setAuthReady(true)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return
      if (nextSession && nextSession.user?.id !== ADMIN_UID) {
        await supabase.auth.signOut()
        setSession(null)
        setAuthError('Esta cuenta no tiene permiso para administrar la tienda.')
        return
      }
      setAuthError('')
      setSession(nextSession)
    })

    return () => {
      mounted = false
      subscription?.subscription?.unsubscribe()
    }
  }, [])

  const fetchAdminData = useCallback(async () => {
    if (!supabase) return { error: '', catalogMonth: null, products: [] }

    try {
      const [settingsRes, productsRes] = await Promise.all([
        supabase.from('catalog_settings').select('catalog_month').eq('id', 1).maybeSingle(),
        supabase
          .from('products')
          .select('id, name, description, category, image_url, video_url, available, featured, sort_order, created_at')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false }),
      ])

      if (settingsRes.error) throw settingsRes.error
      if (productsRes.error) throw productsRes.error

      return {
        error: '',
        catalogMonth: settingsRes.data?.catalog_month || null,
        products: productsRes.data ?? [],
      }
    } catch {
      return {
        error: 'No pudimos cargar tus productos. Intenta recargar la página.',
        catalogMonth: null,
        products: [],
      }
    }
  }, [])

  const loadAdminData = useCallback(async () => {
    if (!supabase || !session) return
    setLoadingData(true)
    setDataError('')
    const result = await fetchAdminData()
    if (result.catalogMonth) setCatalogMonth(result.catalogMonth)
    if (!result.error) setProducts(result.products)
    setDataError(result.error)
    setLoadingData(false)
  }, [fetchAdminData, session])

  useEffect(() => {
    if (session?.user?.id !== ADMIN_UID) return

    let active = true
    fetchAdminData().then((result) => {
      if (!active) return
      if (result.catalogMonth) setCatalogMonth(result.catalogMonth)
      if (!result.error) setProducts(result.products)
      setDataError(result.error)
      setLoadingData(false)
    })

    return () => {
      active = false
    }
  }, [fetchAdminData, session])

  const handleSignOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setSession(null)
    setProducts([])
  }

  const handleSaveMonth = async (e) => {
    e.preventDefault()
    if (!supabase) return
    const cleanMonth = catalogMonth.trim()
    if (!cleanMonth) return

    setSavingMonth(true)
    setDataError('')

    try {
      const { error } = await supabase
        .from('catalog_settings')
        .update({ catalog_month: cleanMonth })
        .eq('id', 1)

      if (error) throw error
      showToast('¡Listo! Cambios publicados en la tienda')
    } catch {
      setDataError('No se pudo guardar el mes del catálogo. Intenta de nuevo.')
    } finally {
      setSavingMonth(false)
    }
  }

  const handleToggleAvailable = async (item) => {
    if (!supabase || togglingId) return
    const nextAvailable = !item.available

    setTogglingId(item.id)
    setProducts((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, available: nextAvailable } : p)),
    )

    try {
      const { error } = await supabase
        .from('products')
        .update({ available: nextAvailable })
        .eq('id', item.id)

      if (error) throw error
      showToast(
        nextAvailable
          ? '¡Listo! Producto visible en la tienda'
          : '¡Listo! Producto marcado como Agotado',
      )
    } catch {
      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, available: item.available } : p)),
      )
      setDataError('No se pudo cambiar la disponibilidad. Intenta de nuevo.')
    } finally {
      setTogglingId(null)
    }
  }

  const categoryCounts = useMemo(() => {
    const counts = { Todos: products.length }
    CATEGORIES.forEach((cat) => {
      counts[cat] = 0
    })
    products.forEach((p) => {
      if (counts[p.category] !== undefined) counts[p.category] += 1
    })
    return counts
  }, [products])

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'Todos') return products
    return products.filter((p) => p.category === activeCategory)
  }, [products, activeCategory])

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <div className="flex items-center gap-2.5 text-base font-semibold text-ink-soft">
          <Loader2 size={20} className="animate-spin text-rose" />
          Cargando panel...
        </div>
      </div>
    )
  }

  if (!session || session.user?.id !== ADMIN_UID) {
    return <AdminLogin initialError={authError} />
  }

  return (
    <div className="min-h-screen bg-cream pb-16">
      {/* a) Cabecera */}
      <header className="sticky top-0 z-30 border-b border-gold/25 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <span className="min-w-0 truncate bg-gradient-to-r from-rose-deep via-rose to-gold bg-clip-text pr-2 font-script text-2xl leading-[1.35] text-transparent sm:text-3xl">
            Era Select Store
          </span>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-gold/30 bg-white px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-peach sm:px-4 sm:text-sm"
            >
              Ver mi tienda <ExternalLink size={14} />
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Cerrar sesión"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-gold/25 bg-cream px-3 py-1.5 text-xs font-bold text-ink-soft transition-colors hover:bg-blush/70 hover:text-rose-deep sm:px-3.5 sm:text-sm"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-6">
        {dataError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose/30 bg-blush/60 px-4 py-3 text-sm font-semibold text-rose-deep"
          >
            {dataError}
          </div>
        )}

        {/* b) Bloque "Mes del catálogo" */}
        <section className="rounded-3xl border border-gold/25 bg-white p-5 shadow-sm">
          <h1 className="font-serif text-xl font-bold text-ink">Mes del catálogo</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Este texto aparece en la portada principal de tu tienda.
          </p>

          <form onSubmit={handleSaveMonth} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              aria-label="Mes del catálogo"
              value={catalogMonth}
              onChange={(e) => setCatalogMonth(e.target.value)}
              placeholder="Ej. Diciembre 2026"
              className="min-h-[48px] flex-1 rounded-2xl border border-gold/30 bg-cream/50 px-4 text-base font-semibold text-ink outline-none transition-colors focus:border-rose focus:bg-white"
            />
            <button
              type="submit"
              disabled={savingMonth || !catalogMonth.trim()}
              className="min-h-[48px] shrink-0 rounded-full bg-slate px-6 py-2.5 text-sm font-bold text-white transition-[transform,background-color] duration-200 hover:bg-ink active:scale-[0.98] disabled:opacity-60 sm:text-base"
            >
              {savingMonth ? 'Guardando...' : 'Guardar mes'}
            </button>
          </form>
        </section>

        {/* c) Bloque "Mis productos" */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink">Mis productos</h2>
              <p className="text-sm text-ink-soft">
                {products.length} {products.length === 1 ? 'producto en total' : 'productos en total'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalState({ open: true, product: null })}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-slate px-6 py-3.5 text-base font-bold text-white shadow-sm transition-[transform,background-color] duration-200 hover:bg-ink active:scale-[0.99]"
          >
            <Plus size={20} /> Agregar producto
          </button>

          {/* Filtro por categoría */}
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Filtrar productos por categoría"
          >
            {['Todos', ...CATEGORIES].map((cat) => {
              const selected = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[40px] shrink-0 rounded-full border px-4 py-1.5 text-sm font-bold transition-colors ${
                    selected
                      ? 'border-slate bg-slate text-white'
                      : 'border-gold/30 bg-white text-ink hover:bg-peach/60'
                  }`}
                >
                  {cat} ({categoryCounts[cat] ?? 0})
                </button>
              )
            })}
          </div>

          {/* Lista de tarjetas */}
          {loadingData ? (
            <div className="space-y-3" aria-label="Cargando productos">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-3xl border border-gold/20 bg-white p-3.5"
                >
                  <div className="size-20 shrink-0 animate-pulse rounded-2xl bg-peach-deep/60" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-40 animate-pulse rounded-full bg-peach-deep/70" />
                    <div className="h-3 w-24 animate-pulse rounded-full bg-peach/80" />
                    <div className="h-10 w-full animate-pulse rounded-full bg-peach/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-gold/25 bg-white p-8 text-center">
              <p className="text-base font-semibold text-ink">
                No hay productos en {activeCategory === 'Todos' ? 'tu catálogo' : activeCategory}.
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                Toca &ldquo;Agregar producto&rdquo; arriba para publicar el primero.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredProducts.map((item) => {
                const isAvailable = item.available !== false
                const isBusy = togglingId === item.id
                return (
                  <li
                    key={item.id}
                    className={`rounded-3xl border bg-white p-3.5 shadow-sm transition-opacity sm:p-4 ${
                      isAvailable ? 'border-gold/25' : 'border-stone bg-white/80 opacity-85'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-peach sm:size-24">
                        <img
                          src={resolveMediaUrl(item.image_url)}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        {item.video_url && (
                          <span
                            title="Tiene video"
                            className="absolute bottom-1 right-1 flex size-6 items-center justify-center rounded-full bg-ink/80 text-white"
                          >
                            <Film size={12} />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <span className="inline-block text-xs font-bold uppercase tracking-wide text-rose">
                          {item.category}
                        </span>
                        <h3 className="mt-0.5 truncate text-base font-bold text-ink sm:text-lg">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center gap-2.5 border-t border-gold/15 pt-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleAvailable(item)}
                        aria-pressed={isAvailable}
                        className={`flex min-h-[44px] flex-1 items-center justify-between rounded-full border px-4 py-2 text-sm font-bold transition-colors active:scale-[0.99] disabled:opacity-60 ${
                          isAvailable
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-stone bg-stone/40 text-ink-soft'
                        }`}
                      >
                        <span>{isBusy ? 'Guardando...' : isAvailable ? 'Disponible' : 'Agotado'}</span>
                        <span
                          aria-hidden="true"
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                            isAvailable ? 'bg-emerald-600' : 'bg-ink-soft/40'
                          }`}
                        >
                          <span
                            className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
                              isAvailable ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalState({ open: true, product: item })}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-gold/30 bg-cream px-4 py-2 text-sm font-bold text-ink transition-colors hover:bg-peach active:scale-95"
                      >
                        <Pencil size={15} /> Editar
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>

      {modalState.open && (
        <ProductFormModal
          product={modalState.product}
          onClose={() => setModalState({ open: false, product: null })}
          onSaved={async (message) => {
            setModalState({ open: false, product: null })
            await loadAdminData()
            showToast(message)
          }}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-900 shadow-lg"
        >
          <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}

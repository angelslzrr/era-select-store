import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Categories from './components/Categories'
import Products from './components/Products'
import Shipping from './components/Shipping'
import Contact from './components/Contact'
import useCatalog from './hooks/useCatalog'

const AdminPage = lazy(() => import('./pages/AdminPage'))
const CURRENT_YEAR = new Date().getFullYear()

function isAdminPath() {
  if (typeof window === 'undefined') return false
  const clean = window.location.pathname.replace(/\/+$/, '') || '/'
  return clean === '/admin'
}

function Storefront() {
  const { settings, products, loading, error, reload } = useCatalog()

  const availableCategories = useMemo(
    () => new Set(products.map((p) => p.category)),
    [products],
  )

  return (
    <>
      <Navbar />
      <main>
        <Hero
          catalogMonth={settings.catalog_month}
          badgeSubtitle={settings.badge_subtitle}
          loading={loading}
        />
        <Categories availableCategories={availableCategories} />
        <Products products={products} loading={loading} error={error} onRetry={reload} />
        <Shipping />
        <Contact />
      </main>
      <footer className="py-8 text-center text-sm text-ink-soft">
        © {CURRENT_YEAR} Era Select Store · Hecho con cariño
      </footer>
    </>
  )
}

export default function App() {
  const [adminRoute, setAdminRoute] = useState(isAdminPath)

  useEffect(() => {
    const onPopState = () => setAdminRoute(isAdminPath())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  if (adminRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-cream text-base font-semibold text-ink-soft">
            Cargando panel de administración...
          </div>
        }
      >
        <AdminPage />
      </Suspense>
    )
  }

  return <Storefront />
}

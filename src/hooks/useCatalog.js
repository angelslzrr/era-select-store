import { useCallback, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const DEFAULT_SETTINGS = {
  catalog_month: 'Diciembre 2026',
  badge_subtitle: 'Stock actualizado',
  show_prices: false,
}

export default function useCatalog() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchCatalog = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Falta configurar la conexión con la tienda.', settings: null, products: [] }
    }

    try {
      const [settingsRes, productsRes] = await Promise.all([
        supabase
          .from('catalog_settings')
          .select('catalog_month, badge_subtitle, show_prices')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('products')
          .select('id, name, description, category, image_url, video_url, available, featured, sort_order, created_at')
          .eq('available', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false }),
      ])

      if (settingsRes.error) throw settingsRes.error
      if (productsRes.error) throw productsRes.error

      return {
        error: null,
        settings: settingsRes.data
          ? {
              catalog_month: settingsRes.data.catalog_month || DEFAULT_SETTINGS.catalog_month,
              badge_subtitle: settingsRes.data.badge_subtitle || DEFAULT_SETTINGS.badge_subtitle,
              show_prices: Boolean(settingsRes.data.show_prices),
            }
          : null,
        products: productsRes.data ?? [],
      }
    } catch (err) {
      console.error('Error cargando el catálogo:', err)
      return { error: 'No pudimos cargar el catálogo en este momento.', settings: null, products: [] }
    }
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await fetchCatalog()
    if (result.settings) setSettings(result.settings)
    setProducts(result.products)
    setError(result.error)
    setLoading(false)
  }, [fetchCatalog])

  useEffect(() => {
    let active = true
    fetchCatalog().then((result) => {
      if (!active) return
      if (result.settings) setSettings(result.settings)
      setProducts(result.products)
      setError(result.error)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [fetchCatalog])

  return { settings, products, loading, error, reload }
}

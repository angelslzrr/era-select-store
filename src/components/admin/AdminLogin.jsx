import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react'
import { ADMIN_UID, isSupabaseConfigured, supabase } from '../../lib/supabase'

export default function AdminLogin({ initialError = '' }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isSupabaseConfigured || !supabase) {
      setError('Falta configurar la conexión con Supabase.')
      return
    }

    const cleanEmail = email.trim()
    if (!cleanEmail || !password) {
      setError('Escribe tu correo y contraseña para entrar.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })

      if (signInError) {
        setError('Correo o contraseña incorrectos. Revisa tus datos e intenta de nuevo.')
        return
      }

      if (data.user?.id !== ADMIN_UID) {
        await supabase.auth.signOut()
        setError('Esta cuenta no tiene permiso para administrar la tienda.')
      }
    } catch {
      setError('No pudimos iniciar sesión. Verifica tu conexión e intenta otra vez.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-gold/25 bg-white p-6 shadow-[0_12px_36px_rgba(43,47,51,0.08)] sm:p-8">
        <div className="text-center">
          <span className="inline-block bg-gradient-to-r from-rose-deep via-rose to-gold bg-clip-text px-2 py-1 font-script text-4xl leading-[1.35] text-transparent">
            Era Select Store
          </span>
          <h1 className="mt-2 font-serif text-2xl font-bold text-ink">
            Administra tu catálogo
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Inicia sesión para actualizar productos y fotos
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-sm font-bold text-ink">
              Correo electrónico
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu-correo@ejemplo.com"
              className="min-h-[48px] w-full rounded-2xl border border-gold/30 bg-cream/50 px-4 text-base text-ink outline-none transition-colors focus:border-rose focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-bold text-ink">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-[48px] w-full rounded-2xl border border-gold/30 bg-cream/50 pl-4 pr-12 text-base text-ink outline-none transition-colors focus:border-rose focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                className="absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-peach/60 hover:text-ink"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose/30 bg-blush/60 px-4 py-3 text-sm font-semibold text-rose-deep"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-slate px-6 py-3 text-base font-bold text-white shadow-sm transition-[transform,background-color] duration-200 hover:bg-ink active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Lock size={17} />
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>

      <a
        href="/"
        className="mt-6 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} /> Volver a la tienda
      </a>
    </div>
  )
}

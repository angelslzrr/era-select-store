import { useRef } from 'react'
import { Package, Truck } from 'lucide-react'
import useReveal from '../hooks/useReveal'

function DeliveryMotoIcon({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="5.5" cy="17.5" r="2.5" />
      <circle cx="18.5" cy="17.5" r="2.5" />
      <rect x="2.5" y="7" width="5.5" height="4.5" rx="1" />
      <path d="M5.5 17.5H13l2-5.5" />
      <path d="M4 14a3.5 3.5 0 0 1 3.5-2.5h4.5c.8 0 1.4.6 1.2 1.4l-.4 1.6" />
      <path d="M14 6.5h2.2l2.3 11" />
      <path d="M16.8 9.5h1.5c1.1 0 2 .8 2.2 1.9l.5 2.6" />
    </svg>
  )
}

const limaHighlights = ['Motorizado en Lima', 'Aceptamos Plin']

const couriers = [
  {
    name: 'Olva Courier',
    logo: '/images/logo_olva_blancoynegro.png',
    logoClass: 'h-4 w-auto object-contain opacity-90 mix-blend-multiply',
  },
  {
    name: 'Shalom',
    logo: '/images/logo_shalom_blancoynegro.png',
    logoClass: 'h-4 w-auto object-contain opacity-75 mix-blend-multiply',
  },
]

export default function Shipping() {
  const ref = useRef(null)
  useReveal(ref)

  return (
    <section ref={ref} id="envios" className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-24">
      <div data-reveal="0" className="max-w-2xl">
        <h2 className="font-serif text-4xl font-bold leading-tight text-ink md:text-5xl">
          Envíos a todo el Perú
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          Coordinamos tu entrega por WhatsApp de forma rápida y segura.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <article
          data-reveal="1"
          className="flex flex-col justify-between rounded-3xl border border-gold/25 bg-white p-7 shadow-[0_6px_24px_rgba(43,47,51,0.04)] md:p-9"
        >
          <div>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-peach-deep/70 text-slate">
              <DeliveryMotoIcon size={28} />
            </span>
            <h3 className="mt-6 font-serif text-2xl font-bold text-ink">Envíos en Lima</h3>
            <p className="mt-2.5 text-base leading-relaxed text-ink-soft">
              Hacemos entregas por motorizado en Lima Metropolitana. Coordinamos el día y la hora
              contigo por WhatsApp.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {limaHighlights.map((item) => (
              <span
                key={item}
                className="inline-flex items-center whitespace-nowrap rounded-full border border-gold/30 bg-cream px-3.5 py-1.5 text-xs font-bold text-slate sm:text-sm"
              >
                {item}
              </span>
            ))}
          </div>
        </article>

        <article
          data-reveal="2"
          className="flex flex-col justify-between rounded-3xl border border-gold/25 bg-white p-7 shadow-[0_6px_24px_rgba(43,47,51,0.04)] md:p-9"
        >
          <div>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-stone/70 text-slate">
              <Package size={28} strokeWidth={1.6} />
            </span>
            <h3 className="mt-6 font-serif text-2xl font-bold text-ink">Envíos a Provincias</h3>
            <p className="mt-2.5 text-base leading-relaxed text-ink-soft">
              Despachamos a todo el Perú por agencia y te enviamos el comprobante para que sigas tu
              pedido.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {couriers.map(({ name, logo, logoClass }) => (
              <span
                key={name}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-gold/30 bg-cream px-4"
              >
                <Truck size={15} strokeWidth={1.8} className="shrink-0 text-slate/70" aria-hidden="true" />
                <img
                  src={logo}
                  alt={name}
                  loading="lazy"
                  decoding="async"
                  className={logoClass}
                />
              </span>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

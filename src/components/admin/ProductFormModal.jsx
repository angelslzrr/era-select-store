import { useEffect, useState } from 'react'
import { Camera, Film, Loader2, Trash2, X } from 'lucide-react'
import { CATEGORIES, supabase } from '../../lib/supabase'
import {
  compressImage,
  deleteStorageFileIfManaged,
  resolveMediaUrl,
  uploadCatalogFile,
  validateVideoFile,
} from '../../lib/mediaUtils'

export default function ProductFormModal({ product, onClose, onSaved }) {
  const isEditing = Boolean(product)

  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(product?.category ?? CATEGORIES[0])
  const [description, setDescription] = useState(product?.description ?? '')

  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(
    product?.image_url ? resolveMediaUrl(product.image_url) : '',
  )

  const [videoFile, setVideoFile] = useState(null)
  const [videoPreview, setVideoPreview] = useState(
    product?.video_url ? resolveMediaUrl(product.video_url) : '',
  )
  const [removeExistingVideo, setRemoveExistingVideo] = useState(false)

  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [busy, onClose])

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  useEffect(() => {
    return () => {
      if (videoPreview && videoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(videoPreview)
      }
    }
  }, [videoPreview])

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor elige una foto válida (JPG, PNG o WebP).')
      return
    }

    setErrorMessage('')
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    try {
      validateVideoFile(file)
    } catch (err) {
      setErrorMessage(err.message)
      return
    }

    setErrorMessage('')
    setVideoFile(file)
    setRemoveExistingVideo(false)
    setVideoPreview(URL.createObjectURL(file))
  }

  const handleRemoveVideo = () => {
    setVideoFile(null)
    setVideoPreview('')
    setRemoveExistingVideo(true)
    setErrorMessage('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!supabase) {
      setErrorMessage('Falta configurar la conexión con Supabase.')
      return
    }

    const cleanName = name.trim()
    const cleanDesc = description.trim()

    if (!cleanName) {
      setErrorMessage('Escribe el nombre del producto.')
      return
    }

    if (!isEditing && !imageFile) {
      setErrorMessage('Agrega una foto del producto antes de publicar.')
      return
    }

    setBusy(true)
    setErrorMessage('')

    let uploadedImageUrl = null
    let uploadedVideoUrl = null

    try {
      let nextImageUrl = product?.image_url ?? ''
      if (imageFile) {
        setStatusMessage('Preparando foto...')
        const compressed = await compressImage(imageFile)
        setStatusMessage('Subiendo foto...')
        uploadedImageUrl = await uploadCatalogFile(compressed, 'images')
        nextImageUrl = uploadedImageUrl
      }

      let nextVideoUrl = removeExistingVideo ? null : (product?.video_url ?? null)
      if (videoFile) {
        setStatusMessage('Subiendo video...')
        uploadedVideoUrl = await uploadCatalogFile(videoFile, 'videos')
        nextVideoUrl = uploadedVideoUrl
      }

      setStatusMessage('Guardando...')

      if (isEditing) {
        const { error } = await supabase
          .from('products')
          .update({
            name: cleanName,
            category,
            description: cleanDesc,
            image_url: nextImageUrl,
            video_url: nextVideoUrl,
          })
          .eq('id', product.id)

        if (error) throw error

        if (uploadedImageUrl && product.image_url && product.image_url !== uploadedImageUrl) {
          await deleteStorageFileIfManaged(product.image_url)
        }
        if (
          product.video_url &&
          (removeExistingVideo || (uploadedVideoUrl && product.video_url !== uploadedVideoUrl))
        ) {
          await deleteStorageFileIfManaged(product.video_url)
        }
      } else {
        const { error } = await supabase.from('products').insert({
          name: cleanName,
          category,
          description: cleanDesc,
          image_url: nextImageUrl,
          video_url: nextVideoUrl,
          available: true,
          featured: false,
          sort_order: 0,
        })

        if (error) throw error
      }

      await onSaved('¡Listo! Cambios publicados en la tienda')
    } catch (err) {
      if (uploadedImageUrl) await deleteStorageFileIfManaged(uploadedImageUrl)
      if (uploadedVideoUrl) await deleteStorageFileIfManaged(uploadedVideoUrl)
      setErrorMessage(err?.message || 'Ocurrió un problema al guardar. Intenta otra vez.')
    } finally {
      setBusy(false)
      setStatusMessage('')
    }
  }

  const handleMarkSoldOut = async () => {
    if (!product || !supabase) return
    setBusy(true)
    setStatusMessage('Marcando como agotado...')
    setErrorMessage('')

    try {
      const { error } = await supabase
        .from('products')
        .update({ available: false })
        .eq('id', product.id)

      if (error) throw error
      await onSaved('¡Listo! Producto marcado como Agotado')
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo actualizar el estado del producto.')
    } finally {
      setBusy(false)
      setStatusMessage('')
    }
  }

  const handleDelete = async () => {
    if (!product || !supabase) return
    setBusy(true)
    setStatusMessage('Eliminando producto...')
    setErrorMessage('')

    try {
      const { error } = await supabase.from('products').delete().eq('id', product.id)
      if (error) throw error

      await deleteStorageFileIfManaged(product.image_url)
      await deleteStorageFileIfManaged(product.video_url)

      await onSaved('Producto eliminado del catálogo')
    } catch (err) {
      setErrorMessage(err?.message || 'No pudimos eliminar el producto. Intenta de nuevo.')
    } finally {
      setBusy(false)
      setStatusMessage('')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/65 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={() => !busy && onClose()}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-gold/25 bg-cream shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gold/20 bg-cream/95 px-5 py-4 backdrop-blur-md">
          <h2 id="product-modal-title" className="font-serif text-xl font-bold text-ink sm:text-2xl">
            {isEditing ? 'Editar producto' : 'Agregar producto'}
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex size-11 items-center justify-center rounded-full border border-gold/25 bg-white text-ink transition-colors hover:bg-peach active:scale-95 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {/* 1. Foto del producto */}
          <div>
            <span className="mb-2 block text-sm font-bold text-ink">Foto del producto</span>
            <div className="overflow-hidden rounded-2xl border border-gold/25 bg-white p-3">
              {imagePreview ? (
                <div className="mb-3 aspect-[4/3] w-full overflow-hidden rounded-xl bg-peach/50">
                  <img
                    src={imagePreview}
                    alt="Vista previa del producto"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="mb-3 flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-gold/35 bg-cream/70 px-4 text-center text-ink-soft">
                  <Camera size={32} className="mb-2 text-rose" />
                  <p className="text-sm font-semibold">Aquí verás la foto del producto</p>
                </div>
              )}

              <label className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-gold/35 bg-cream px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-peach active:scale-[0.99]">
                <Camera size={18} />
                {imagePreview ? 'Cambiar foto' : 'Elegir foto de la galería'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={busy}
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>
              <p className="mt-2 text-center text-xs text-ink-soft">
                Se ajusta automáticamente para que cargue rápido en la tienda.
              </p>
            </div>
          </div>

          {/* 2. Nombre */}
          <div>
            <label htmlFor="product-name" className="mb-1.5 block text-sm font-bold text-ink">
              Nombre del producto
            </label>
            <input
              id="product-name"
              type="text"
              required
              disabled={busy}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Taza Hello Kitty con tapa"
              className="min-h-[48px] w-full rounded-2xl border border-gold/30 bg-white px-4 text-base text-ink outline-none transition-colors focus:border-rose disabled:opacity-60"
            />
          </div>

          {/* 3. Categoría */}
          <div>
            <label htmlFor="product-category" className="mb-1.5 block text-sm font-bold text-ink">
              Categoría
            </label>
            <select
              id="product-category"
              disabled={busy}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[48px] w-full rounded-2xl border border-gold/30 bg-white px-4 text-base font-semibold text-ink outline-none transition-colors focus:border-rose disabled:opacity-60"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Descripción */}
          <div>
            <label htmlFor="product-description" className="mb-1.5 block text-sm font-bold text-ink">
              Descripción
            </label>
            <textarea
              id="product-description"
              rows={3}
              disabled={busy}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cuéntale a tus clientes qué incluye o por qué es especial..."
              className="w-full rounded-2xl border border-gold/30 bg-white px-4 py-3 text-base text-ink outline-none transition-colors focus:border-rose disabled:opacity-60"
            />
          </div>

          {/* 5. Video opcional */}
          <div className="rounded-2xl border border-gold/25 bg-white p-4">
            <div className="flex items-start gap-2.5">
              <Film size={19} className="mt-0.5 shrink-0 text-rose" />
              <div>
                <p className="text-sm font-bold text-ink">
                  Video de demostración (opcional, ideal para ventiladores · máx. 15 MB)
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  Si no subes video, el producto se mostrará solo con su foto.
                </p>
              </div>
            </div>

            {videoPreview && (
              <div className="mt-3 overflow-hidden rounded-xl bg-black">
                <video
                  key={videoPreview}
                  src={videoPreview}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-56 w-full object-contain"
                />
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-gold/35 bg-cream px-4 py-2 text-sm font-bold text-ink transition-colors hover:bg-peach">
                <Film size={16} />
                {videoPreview ? 'Cambiar video' : 'Subir video'}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  disabled={busy}
                  onChange={handleVideoChange}
                  className="sr-only"
                />
              </label>

              {videoPreview && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRemoveVideo}
                  className="min-h-[44px] rounded-full border border-rose/30 bg-blush/50 px-4 py-2 text-sm font-bold text-rose-deep transition-colors hover:bg-blush disabled:opacity-50"
                >
                  Quitar video
                </button>
              )}
            </div>
          </div>

          {statusMessage && (
            <div
              aria-live="polite"
              className="flex items-center justify-center gap-2 rounded-2xl border border-gold/30 bg-peach/70 px-4 py-3 text-sm font-bold text-ink"
            >
              <Loader2 size={16} className="animate-spin text-rose" />
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl border border-rose/35 bg-blush/70 px-4 py-3 text-sm font-semibold text-rose-deep"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-slate px-6 py-3 text-base font-bold text-white shadow-sm transition-[transform,background-color] duration-200 hover:bg-ink active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {busy ? (statusMessage || 'Guardando...') : isEditing ? 'Guardar cambios' : 'Publicar producto'}
          </button>

          {isEditing && !confirmDeleteOpen && (
            <div className="mt-6 border-t border-gold/25 pt-5 text-center">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-rose-deep transition-colors hover:bg-blush/60 disabled:opacity-50"
              >
                <Trash2 size={16} /> Eliminar producto
              </button>
            </div>
          )}

          {isEditing && confirmDeleteOpen && (
            <div className="mt-6 space-y-3 rounded-2xl border border-rose/30 bg-blush/45 p-4">
              <p className="text-base font-bold text-ink">¿Seguro que quieres eliminar este producto?</p>
              <p className="text-sm leading-relaxed text-ink-soft">
                Si solo se acabó el stock, te conviene marcarlo como <strong>Agotado</strong> para
                no perder la foto ni la descripción.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMarkSoldOut}
                  className="min-h-[46px] w-full rounded-full border border-gold/35 bg-white px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-peach disabled:opacity-50"
                >
                  Marcar como Agotado
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="min-h-[46px] w-full rounded-full bg-rose-deep px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-rose disabled:opacity-50"
                >
                  Sí, eliminar definitivamente
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="min-h-[44px] w-full rounded-full px-4 py-2 text-sm font-semibold text-ink-soft transition-colors hover:bg-white/70"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

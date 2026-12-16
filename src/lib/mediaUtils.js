import { CATALOG_MEDIA_BUCKET, SUPABASE_URL, supabase } from './supabase'

export const MAX_MEDIA_SIZE_BYTES = 15 * 1024 * 1024
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

const PUBLIC_BUCKET_SEGMENT = `/storage/v1/object/public/${CATALOG_MEDIA_BUCKET}/`

/**
 * Resolves a media URL for display. External/blob URLs pass through unchanged;
 * local /images/catalogo/... paths are URI-encoded because filenames contain spaces.
 */
export function resolveMediaUrl(url) {
  if (!url) return ''
  if (/^(https?:\/\/|blob:|data:)/i.test(url)) return url
  return encodeURI(url)
}

/**
 * Extracts the storage object path ONLY when the URL points to the `catalog-media`
 * public bucket in this Supabase project. Local paths like `/images/catalogo/...` return null.
 */
export function extractCatalogMediaPath(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('http')) {
    return null
  }

  try {
    const parsed = new URL(url)
    if (SUPABASE_URL) {
      const expectedOrigin = new URL(SUPABASE_URL).origin
      if (parsed.origin !== expectedOrigin) return null
    }

    const segmentIndex = parsed.pathname.indexOf(PUBLIC_BUCKET_SEGMENT)
    if (segmentIndex === -1) return null

    const rawPath = parsed.pathname.slice(segmentIndex + PUBLIC_BUCKET_SEGMENT.length)
    const decodedPath = decodeURIComponent(rawPath).replace(/^\/+/, '')
    return decodedPath || null
  } catch {
    return null
  }
}

/**
 * Deletes an old file from Supabase Storage ONLY if its URL belongs to `catalog-media`.
 * Best-effort cleanup: logs warnings without throwing so product edits never break.
 */
export async function deleteStorageFileIfManaged(url) {
  const objectPath = extractCatalogMediaPath(url)
  if (!objectPath || !supabase) return

  try {
    const { error } = await supabase.storage.from(CATALOG_MEDIA_BUCKET).remove([objectPath])
    if (error) {
      console.warn('No se pudo eliminar el archivo anterior de Storage:', error.message)
    }
  } catch (err) {
    console.warn('Error inesperado al limpiar archivo anterior de Storage:', err)
  }
}

async function loadImageDimensionsAndSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      }
    } catch {
      // Fallback to HTMLImageElement if createImageBitmap fails on exotic formats
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'))
      image.src = objectUrl
    })
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    }
  } catch (err) {
    URL.revokeObjectURL(objectUrl)
    throw err
  }
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

/**
 * Lightly resizes and compresses an image in the browser before uploading to Storage.
 */
export async function compressImage(file, { maxDimension = 1600, quality = 0.82 } = {}) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Por favor elige una imagen válida (JPG, PNG o WebP).')
  }

  const source = await loadImageDimensionsAndSource(file)
  try {
    const longestSide = Math.max(source.width, source.height)
    const needsResize = longestSide > maxDimension
    const scale = needsResize ? maxDimension / longestSide : 1
    const targetWidth = Math.max(1, Math.round(source.width * scale))
    const targetHeight = Math.max(1, Math.round(source.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Tu navegador no pudo preparar la foto. Intenta nuevamente.')
    }

    source.draw(ctx, targetWidth, targetHeight)

    let blob = await canvasToBlob(canvas, 'image/webp', quality)
    let ext = 'webp'
    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality)
      ext = 'jpg'
    }

    if (!blob) {
      if (file.size <= MAX_MEDIA_SIZE_BYTES) return file
      throw new Error('No se pudo comprimir la foto. Elige una imagen más ligera.')
    }

    if (!needsResize && file.size <= blob.size && file.size <= MAX_MEDIA_SIZE_BYTES) {
      return file
    }

    if (blob.size > MAX_MEDIA_SIZE_BYTES) {
      throw new Error('La foto sigue pesando más de 15 MB. Intenta con otra imagen.')
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'producto'
    return new File([blob], `${baseName}.${ext}`, { type: blob.type })
  } finally {
    source.cleanup()
  }
}

/**
 * Validates a selected video file (max 15 MB and supported format) before upload.
 */
export function validateVideoFile(file) {
  if (!file) {
    throw new Error('No se seleccionó ningún video.')
  }

  if (file.size > MAX_MEDIA_SIZE_BYTES) {
    throw new Error('El video pesa más de 15 MB. Intenta recortarlo o grabar uno más corto.')
  }

  const lowerName = file.name.toLowerCase()
  const hasAllowedExt =
    lowerName.endsWith('.mp4') || lowerName.endsWith('.webm') || lowerName.endsWith('.mov')
  const hasAllowedMime = ALLOWED_VIDEO_MIME_TYPES.includes(file.type)

  if (!hasAllowedMime && !(file.type === '' && hasAllowedExt)) {
    throw new Error('Formato de video no compatible. Usa MP4, WebM o MOV.')
  }
}

function getSafeExtension(file) {
  const mime = (file.type || '').toLowerCase()
  const mimeMap = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/avif': 'avif',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
  }
  if (mimeMap[mime]) return mimeMap[mime]

  const match = /\.([a-z0-9]{2,5})$/i.exec(file.name || '')
  return match ? match[1].toLowerCase() : 'bin'
}

/**
 * Uploads an image or video to the `catalog-media` bucket and returns its public URL.
 */
export async function uploadCatalogFile(file, folder = 'products') {
  if (!supabase) {
    throw new Error('Falta configurar la conexión con Supabase.')
  }

  const ext = getSafeExtension(file)
  const randomPart = Math.random().toString(36).slice(2, 8)
  const objectPath = `${folder}/${Date.now()}-${randomPart}.${ext}`

  const { error } = await supabase.storage.from(CATALOG_MEDIA_BUCKET).upload(objectPath, file, {
    cacheControl: '31536000',
    upsert: false,
    contentType: file.type || undefined,
  })

  if (error) {
    throw new Error(error.message || 'No se pudo subir el archivo. Intenta de nuevo.')
  }

  const { data } = supabase.storage.from(CATALOG_MEDIA_BUCKET).getPublicUrl(objectPath)
  return data.publicUrl
}

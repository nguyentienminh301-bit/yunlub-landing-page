'use client'

import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { sortSizes, type Product, type SizeTable } from '../store/catalog'
import { button, buttonLight, input } from './ui'

const BUCKET = 'product-images'
const MAX_IMAGE_SIDE = 1600

// Thu nhỏ ngay trên máy admin: ảnh chụp điện thoại nặng 5-10MB sẽ còn vài trăm KB
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85))
  // Trình duyệt không hỗ trợ WebP sẽ tự trả về PNG, vẫn giữ được nền trong suốt
  const blob = await encode('image/webp')
  if (!blob) throw new Error('Không đọc được ảnh')
  return blob
}

async function uploadImage(file: File): Promise<string> {
  const blob = await shrinkImage(file)
  const path = `${crypto.randomUUID()}.${blob.type.split('/')[1]}`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

// Bảng size nhập dạng chữ: dòng đầu là tiêu đề cột, các cột cách nhau bằng dấu |
const tableToText = (table?: SizeTable) =>
  table ? [table.head, ...table.rows].map((row) => row.join(' | ')).join('\n') : ''

function textToTable(title: string, text: string): SizeTable | null {
  const [head, ...rows] = text
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => line.split('|').map((cell) => cell.trim()))
  if (!head) return null
  if (!rows.length || rows.some((row) => row.length !== head.length)) {
    throw new Error(`Bảng "${title}": mỗi dòng phải có đúng ${head.length} cột, cách nhau bằng dấu |`)
  }
  return { title, head, rows }
}

const MEASUREMENTS = 'Clothing measurements (cm)'
const BODY = 'Body recommendations'

function ImageField({ label, hint, urls, multiple, onChange, onBusy }: {
  label: string
  hint?: string
  urls: string[]
  multiple?: boolean
  onChange: (urls: string[]) => void
  onBusy: (busy: boolean) => void
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const field = e.currentTarget
    const files = Array.from(field.files ?? [])
    if (!files.length) return
    setError('')
    setBusy(true)
    onBusy(true)
    try {
      const uploaded = await Promise.all(files.map(uploadImage))
      onChange(multiple ? [...urls, ...uploaded] : uploaded)
    } catch (err) {
      console.error('Lỗi tải ảnh:', err)
      setError('Không tải được ảnh. Hãy dùng ảnh JPG, PNG hoặc WebP rồi thử lại.')
    } finally {
      field.value = ''
      setBusy(false)
      onBusy(false)
    }
  }

  return (
    <div>
      <label className="block">
        {label}
        {hint && <span className="block text-neutral-500">{hint}</span>}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          disabled={busy}
          onChange={handleFiles}
          className="mt-2 block w-full"
        />
      </label>
      {busy && <p>Đang tải ảnh lên…</p>}
      <p role="alert" className="text-red-600">{error}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {urls.map((url) => (
          <div key={url} className="w-24">
            <img src={url} alt="" className="size-24 bg-neutral-100 object-contain" />
            <button type="button" onClick={() => onChange(urls.filter((u) => u !== url))} className="text-neutral-500 underline">
              Bỏ ảnh
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ProductForm({ product, categories, onClose }: {
  product: Product | null
  categories: string[]
  onClose: (saved: boolean) => void
}) {
  const [name, setName] = useState(product?.name ?? '')
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const [category, setCategory] = useState(product?.category ?? '')
  const [image, setImage] = useState(product?.image_url ? [product.image_url] : [])
  const [images, setImages] = useState(product?.images ?? [])
  const [rackFront, setRackFront] = useState(product?.rack_front ? [product.rack_front] : [])
  const [rackSide, setRackSide] = useState(product?.rack_side ? [product.rack_side] : [])
  const [sizes, setSizes] = useState<{ size: string; quantity: string }[]>(
    product
      ? sortSizes(product.stock).map(([size, quantity]) => ({ size, quantity: String(quantity) }))
      : ['M', 'L', 'XL', 'XXL'].map((size) => ({ size, quantity: '' }))
  )
  const [details, setDetails] = useState(product?.details ?? '')
  const [care, setCare] = useState(product?.care ?? '')
  const [measurements, setMeasurements] = useState(tableToText(product?.size_guide.find((t) => t.title === MEASUREMENTS)))
  const [body, setBody] = useState(tableToText(product?.size_guide.find((t) => t.title === BODY)))
  const [isActive, setIsActive] = useState(product?.is_active ?? true)
  const [uploads, setUploads] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const trackUpload = (busy: boolean) => setUploads((count) => count + (busy ? 1 : -1))
  const setSizeRow = (index: number, patch: Partial<{ size: string; quantity: string }>) =>
    setSizes((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  const buildValues = () => {
    if (!image.length) throw new Error('Chưa có ảnh chính')
    if (rackFront.length !== rackSide.length) throw new Error('Ảnh treo móc phải có đủ cả mặt trước và mặt nghiêng')
    const stock: Record<string, number> = {}
    for (const row of sizes) {
      const size = row.size.trim()
      if (!row.quantity.trim()) continue // để trống số lượng = không bán size này
      if (!size) throw new Error('Có dòng số lượng chưa ghi size')
      if (size in stock) throw new Error(`Size ${size} bị nhập hai lần`)
      stock[size] = Number(row.quantity)
    }
    if (!Object.keys(stock).length) throw new Error('Nhập số lượng cho ít nhất một size')
    return {
      name: name.trim(),
      price: Number(price),
      category: category.trim(),
      image_url: image[0],
      images,
      rack_front: rackFront[0] ?? null,
      rack_side: rackSide[0] ?? null,
      stock,
      details: details.trim() || null,
      care: care.trim() || null,
      size_guide: [textToTable(MEASUREMENTS, measurements), textToTable(BODY, body)].filter((t) => t !== null),
      is_active: isActive,
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    let values
    try {
      values = buildValues()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dữ liệu chưa hợp lệ')
      return
    }

    setSaving(true)
    if (!product) {
      const { error } = await supabase.from('products').insert(values)
      setSaving(false)
      if (error) setError(`Không lưu được: ${error.message}`)
      else onClose(true)
      return
    }

    // Khách có thể đặt hàng trong lúc form đang mở. Kho không sửa thì không gửi lên;
    // có sửa thì chỉ ghi khi kho trong database vẫn như lúc mở form.
    const { stock, ...rest } = values
    const stockChanged =
      JSON.stringify(sortSizes(stock)) !== JSON.stringify(sortSizes(product.stock))
    let update = supabase.from('products').update(stockChanged ? values : rest).eq('id', product.id)
    if (stockChanged) update = update.eq('stock', JSON.stringify(product.stock))
    const { data, error } = await update.select('id')
    setSaving(false)
    if (error) setError(`Không lưu được: ${error.message}`)
    else if (!data.length) setError('Chưa lưu: tồn kho vừa thay đổi do có đơn mới. Bấm Hủy rồi mở lại để lấy số mới.')
    else onClose(true)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-base font-semibold">{product ? `Sửa: ${product.name}` : 'Thêm sản phẩm'}</h2>

      <div className="grid gap-4 md:grid-cols-3">
        <label>
          Tên sản phẩm
          <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </label>
        <label>
          Giá (VND)
          <input required type="number" min={1000} step={1} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className={input} />
        </label>
        <label>
          Danh mục (chọn hoặc gõ mới)
          <input required maxLength={40} list="categories" value={category} onChange={(e) => setCategory(e.target.value)} className={input} />
          <datalist id="categories">
            {categories.map((item) => <option key={item} value={item} />)}
          </datalist>
        </label>
      </div>

      <ImageField label="Ảnh chính" urls={image} onChange={setImage} onBusy={trackUpload} />

      <fieldset>
        <legend>Số lượng theo size (để trống = không bán size đó, 0 = hết hàng)</legend>
        <div className="mt-2 space-y-2">
          {sizes.map((row, i) => (
            <div key={i} className="flex max-w-sm items-center gap-2">
              <input aria-label="Size" maxLength={20} value={row.size} onChange={(e) => setSizeRow(i, { size: e.target.value })} className={input} />
              <input aria-label={`Số lượng size ${row.size}`} type="number" min={0} max={100000} step={1} inputMode="numeric" value={row.quantity} onChange={(e) => setSizeRow(i, { quantity: e.target.value })} className={input} />
              <button type="button" onClick={() => setSizes((rows) => rows.filter((_, j) => j !== i))} className="shrink-0 text-neutral-500 underline">Xóa</button>
            </div>
          ))}
          <button type="button" onClick={() => setSizes((rows) => [...rows, { size: '', quantity: '' }])} className={buttonLight}>Thêm size</button>
        </div>
      </fieldset>

      <label className="flex items-center gap-2">
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
        Hiện trên web
      </label>

      <details className="border-t border-neutral-200 pt-4">
        <summary className="cursor-pointer">Thông tin thêm (không bắt buộc)</summary>
        <div className="mt-4 space-y-6">
          <ImageField label="Ảnh phụ" multiple urls={images} onChange={setImages} onBusy={trackUpload} />
          <label className="block">
            Mô tả, chất liệu (mỗi dòng một ý)
            <textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} className={input} />
          </label>
          <label className="block">
            Cách giặt
            <textarea rows={2} value={care} onChange={(e) => setCare(e.target.value)} className={input} />
          </label>
          <label className="block">
            Bảng số đo (dòng đầu là tên cột, các cột cách nhau bằng dấu |)
            <textarea rows={5} value={measurements} onChange={(e) => setMeasurements(e.target.value)} placeholder={'Size | Width | Length\nM | 50 | 70\nL | 52 | 72'} className={`${input} font-mono`} />
          </label>
          <label className="block">
            Gợi ý theo chiều cao, cân nặng
            <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder={'Size | Height (cm) | Weight (kg)\nM | 163 - 169 | 55 - 64'} className={`${input} font-mono`} />
          </label>
          <ImageField label="Ảnh treo móc, mặt trước" hint="690x610, nền trong suốt, đầu móc nằm giữa cạnh trên. Bỏ trống thì web dùng ảnh chính." urls={rackFront} onChange={setRackFront} onBusy={trackUpload} />
          <ImageField label="Ảnh treo móc, mặt nghiêng" hint="Cùng kích thước với ảnh mặt trước." urls={rackSide} onChange={setRackSide} onBusy={trackUpload} />
        </div>
      </details>

      <p role="alert" className="text-red-600">{error}</p>
      <div className="flex gap-3">
        <button disabled={saving || uploads > 0} className={button}>{saving ? 'Đang lưu…' : 'Lưu'}</button>
        <button type="button" disabled={saving} onClick={() => onClose(false)} className={buttonLight}>Hủy</button>
      </div>
    </form>
  )
}

import { supabase } from '../../lib/supabase'

// Menu luôn có các mục này. Loại mới gõ trong trang admin sẽ tự nối vào sau.
export const CATEGORIES = ['All', 'Shorts', 'T-Shirts', 'Combos', 'Tops / Jerseys', 'Bottoms']

export interface SizeTable {
  title: string
  head: string[]
  rows: string[][]
}

export interface Product {
  id: number
  name: string
  price: number
  image_url: string
  category: string
  stock: Record<string, number> // tồn kho theo size, vd { M: 10, L: 26 }
  details: string | null // mỗi dòng là một gạch đầu dòng
  care: string | null
  images: string[] // ảnh phụ
  // Ảnh treo móc: hai ảnh cùng kích thước 690x610, đầu móc nằm giữa cạnh trên để khớp khi xoay.
  // Không có thì sào đồ tự dùng image_url treo dưới một chiếc móc chung.
  rack_front: string | null
  rack_side: string | null
  size_guide: SizeTable[]
  is_active: boolean
}

export type ProductRow = Partial<Product> & { id: number; price: number; description?: string | null }

// Cột trống trong database không được làm vỡ giao diện
export const toProduct = (row: ProductRow): Product => ({
  id: row.id,
  name: row.name || row.description || 'Product',
  price: row.price,
  image_url: row.image_url ?? '',
  category: row.category ?? '',
  stock: row.stock ?? {},
  details: row.details ?? null,
  care: row.care ?? null,
  images: row.images ?? [],
  rack_front: row.rack_front ?? null,
  rack_side: row.rack_side ?? null,
  size_guide: row.size_guide ?? [],
  is_active: row.is_active ?? true,
})

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('*').order('id')
  if (error) throw error
  return (data as ProductRow[]).map(toProduct)
}

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const sizeRank = (size: string) => {
  const index = SIZE_ORDER.indexOf(size.toUpperCase())
  return index < 0 ? SIZE_ORDER.length : index
}
// Size lạ (Free size, 29, 30...) xếp sau, theo thứ tự số
export const sortSizes = (stock: Record<string, number>) =>
  Object.entries(stock).sort(
    ([a], [b]) => sizeRank(a) - sizeRank(b) || a.localeCompare(b, 'en', { numeric: true })
  )

export const normalize = (value: string | null | undefined) =>
  value?.toLowerCase().replace(/\s+/g, '') ?? ''

export function menuCategories(products: Product[]) {
  const menu = [...CATEGORIES]
  for (const { category } of products) {
    if (category && !menu.some((item) => normalize(item) === normalize(category))) menu.push(category)
  }
  return menu
}

export const formatPrice = (price: number) => `${price?.toLocaleString('en-US')}₫`

export const isOutOfStock = (product: Product) =>
  Object.values(product.stock).every((quantity) => quantity <= 0)

export const categoryHref = (category: string) =>
  category === 'All' ? '/store#products' : `/store?category=${encodeURIComponent(category)}#products`

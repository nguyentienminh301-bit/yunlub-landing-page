export const CATEGORIES = ['All', 'Shorts', 'T-Shirts', 'Combos', 'Tops / Jerseys', 'Bottoms']

export interface Product {
  id: number
  price: number
  image_url: string
  description: string
  category: string
  stock: Record<string, number> // tồn kho theo size, vd { M: 10, L: 26 }
}

// Ảnh treo móc của từng sản phẩm (key = id trong bảng products).
// Hai ảnh phải cùng kích thước 690x610 và đầu móc nằm giữa cạnh trên để khớp khi xoay.
// Sản phẩm chưa có trong danh sách sẽ tự dùng image_url treo dưới một chiếc móc chung.
export const RACK_IMAGES: Record<number, { front: string; side: string }> = {
  1: {
    front: '/rack/be-different-shorts-front.webp',
    side: '/rack/be-different-shorts-side.webp',
  },
}

export const formatPrice = (price: number) => `${price?.toLocaleString('en-US')}₫`

export const isOutOfStock = (product: Product) =>
  Object.values(product.stock).every((quantity) => quantity <= 0)

export const categoryHref = (category: string) =>
  category === 'All' ? '/store#products' : `/store?category=${encodeURIComponent(category)}#products`

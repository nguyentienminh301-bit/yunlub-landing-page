import type { Metadata } from 'next'
import { INSTAGRAM_URL } from '../instagram'

export const metadata: Metadata = {
  title: 'Chính sách đổi hàng & hoàn tiền • YUNLUB GALLERY',
  description: 'Chính sách đổi size, đổi hàng lỗi và hoàn tiền của Yunlub Gallery. Exchange & refund policy.',
}

const instagram = (
  <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:opacity-60">
    @yunlubgallery
  </a>
)

// Hai bản phải luôn khớp nội dung: sửa điều khoản nào thì sửa cả tiếng Việt lẫn tiếng Anh.
const POLICIES = [
  {
    lang: 'vi',
    title: 'Chính sách đổi hàng & hoàn tiền',
    sections: [
      {
        heading: 'Điều kiện',
        items: [
          <>Báo shop trong <strong>7 ngày</strong> từ khi nhận hàng, gửi hàng về trong <strong>3 ngày</strong> sau khi shop xác nhận.</>,
          <>Sản phẩm còn nguyên tem mác, chưa mặc (trừ thử size), chưa giặt ủi hay chỉnh sửa, không bẩn hoặc có mùi.</>,
        ],
      },
      {
        heading: 'Đổi size',
        items: [
          <>1 lần mỗi đơn, khách chịu phí ship 2 chiều.</>,
          <>Hết size: đổi sang mẫu có giá bằng hoặc cao hơn, khách bù chênh lệch.</>,
          <>Không áp dụng cho hàng giảm giá, hàng mua bằng voucher, phụ kiện, đồ lót và tất.</>,
        ],
      },
      {
        heading: 'Lỗi từ shop',
        items: [
          <>Gồm hàng lỗi, giao sai hoặc giao thiếu. Áp dụng cho mọi sản phẩm.</>,
          <>Yunlub chịu 100% phí ship và đổi hàng mới hoặc gửi bù.</>,
          <>Nếu hết hàng để đổi, bạn có thể chọn mẫu khác hoặc <strong>được hoàn tiền</strong> qua chuyển khoản trong 5 ngày làm việc sau khi shop xác nhận lỗi và nhận lại hàng (nếu cần gửi trả).</>,
        ],
      },
      {
        heading: 'Cách đổi hàng',
        ordered: true,
        items: [
          <>Nhắn Instagram {instagram} kèm mã đơn và lý do. Nếu hàng lỗi hoặc thiếu, gửi thêm video khui hàng không cắt ghép, hoặc ảnh rõ nét nếu không có video.</>,
          <>Shop phản hồi trong 1–2 ngày làm việc và gửi địa chỉ nhận hàng.</>,
          <>Shop kiểm tra trong 2 ngày làm việc sau khi nhận, rồi gửi hàng mới hoặc hoàn tiền.</>,
        ],
      },
    ],
    note: 'Chính sách này không giới hạn quyền của khách hàng theo pháp luật Việt Nam.',
  },
  {
    lang: 'en',
    title: 'Exchange & refund policy',
    sections: [
      {
        heading: 'Conditions',
        items: [
          <>Contact us within <strong>7 days</strong> of delivery and send the item back within <strong>3 days</strong> of our confirmation.</>,
          <>Items must have tags attached and be unworn (except to try on), unwashed, unironed, unaltered, and free of stains or odours.</>,
        ],
      },
      {
        heading: 'Size exchanges',
        items: [
          <>One per order. You cover shipping both ways.</>,
          <>If your size is sold out, choose another item of equal or higher value and pay the difference.</>,
          <>Not available for sale items, voucher purchases, accessories, underwear or socks.</>,
        ],
      },
      {
        heading: 'Our fault',
        items: [
          <>Covers faulty, wrong or missing items. Applies to all products.</>,
          <>Yunlub covers 100% of shipping and replaces the item or sends what was missing.</>,
          <>If no replacement is in stock, choose another item or <strong>receive a refund</strong> by bank transfer within 5 business days after we confirm the fault and receive the item (if a return is needed).</>,
        ],
      },
      {
        heading: 'How to exchange',
        ordered: true,
        items: [
          <>Message {instagram} on Instagram with your order number and reason. For faulty or missing items, include an unedited unboxing video, or clear photos if you don&apos;t have one.</>,
          <>We reply within 1–2 business days with the return address.</>,
          <>We inspect the item within 2 business days of receiving it, then ship your replacement or issue your refund.</>,
        ],
      },
    ],
    note: 'This policy does not limit your rights under Vietnamese law.',
  },
]

export default function PolicyPage() {
  return (
    <div className="px-4 pt-24 pb-20 md:px-9 md:pt-32 md:pb-28 grid gap-16 md:grid-cols-2 md:gap-12 text-sm leading-6">
      {POLICIES.map(({ lang, title, sections, note }) => {
        const Title = lang === 'vi' ? 'h1' : 'h2'
        return (
          <article key={lang} lang={lang} className="max-w-[520px]">
            <Title className="text-xl leading-7 uppercase">{title}</Title>
            {sections.map(({ heading, items, ordered }) => {
              const List = ordered ? 'ol' : 'ul'
              return (
                <section key={heading} className="mt-9">
                  <h3 className="uppercase tracking-[0.05em]">{heading}</h3>
                  <List className={`mt-2 pl-4 space-y-2 ${ordered ? 'list-decimal' : 'list-disc'}`}>
                    {items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </List>
                </section>
              )
            })}
            <p className="mt-9 text-[#6b6b6b]">{note}</p>
          </article>
        )
      })}
    </div>
  )
}

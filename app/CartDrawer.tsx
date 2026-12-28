'use client'

import React, { useEffect, useRef } from 'react'
import { AnimatePresence, motion, MotionConfig, useIsPresent, type Variants } from 'framer-motion'
import { cartItemKey, useCart, type CartItem } from './CartProvider'
import { useRouter, usePathname } from 'next/navigation'
import { storeFont } from './fonts'

const EASE = [0.16, 1, 0.3, 1] as const
const ADDED_DELAY = 0.25 // Chờ ngăn kéo trượt gần xong rồi mới làm nổi bật sản phẩm vừa thêm

const drawerVariants: Variants = {
    closed: { pointerEvents: 'none' },
    open: { pointerEvents: 'auto' },
}
const backdropVariants: Variants = {
    closed: { opacity: 0, transition: { duration: 0.25 } },
    open: { opacity: 1, transition: { duration: 0.3 } },
}
const panelVariants: Variants = {
    closed: { x: '100%', transition: { duration: 0.3, ease: [0.4, 0, 1, 1] } },
    open: { x: 0, transition: { duration: 0.5, ease: EASE } },
}

interface CartRowProps {
    item: CartItem
    addedSeq?: number // Có giá trị khi đây là sản phẩm vừa được thêm
    onUpdateQuantity: (quantity: number) => void
    onRemove: () => void
}

function CartRow({ item, addedSeq, onUpdateQuantity, onRemove }: CartRowProps) {
    const rowRef = useRef<HTMLDivElement>(null)
    const isPresent = useIsPresent()
    const isNew = addedSeq !== undefined && item.quantity === 1

    // Cuộn danh sách tới sản phẩm vừa thêm
    useEffect(() => {
        const row = rowRef.current
        if (addedSeq && row?.parentElement) row.parentElement.scrollTop = row.offsetTop
    }, [addedSeq])

    return (
        // inert: dòng đang biến mất không nhận thao tác nữa, tránh xoá nhầm dòng khác
        <motion.div
            ref={rowRef}
            inert={!isPresent}
            initial={isNew ? { opacity: 0, x: 48 } : false}
            animate={{ opacity: 1, x: 0, transition: { delay: isNew ? ADDED_DELAY : 0, duration: 0.5, ease: EASE } }}
            exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
            className="overflow-hidden"
        >
            <div className="relative flex items-start gap-4 bg-white p-3 mb-4 border border-[#e5e5e5]">
                {addedSeq && (
                    <motion.div
                        key={addedSeq}
                        aria-hidden="true"
                        initial={{ opacity: 0.1 }}
                        animate={{ opacity: 0 }}
                        transition={{ delay: ADDED_DELAY + 0.3, duration: 0.9 }}
                        className="absolute inset-0 bg-black pointer-events-none"
                    />
                )}
                <div className="w-16 aspect-[4/5] border border-[#e5e5e5] shrink-0 overflow-hidden bg-[#f7f7f7]">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover filter brightness-95" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col space-y-1">
                    <h4 className="text-xs tracking-[0.05em] text-black truncate uppercase">{item.name}</h4>
                    <p className="text-xs text-[#555]">SIZE: <span className="text-black ">{item.size}</span></p>
                    
                    <div className="flex items-center space-x-2 mt-1">
                        <span className="text-xs text-[#828283]">QTY:</span>
                        <div className="flex items-center border border-[#e5e5e5] bg-white">
                            <button type="button" onClick={() => onUpdateQuantity(item.quantity - 1)} className="px-2 py-0.5 text-[#828283] hover:text-black text-xs">-</button>
                            <motion.span
                                key={addedSeq ?? 'idle'}
                                initial={addedSeq && !isNew ? { scale: 1.8 } : false}
                                animate={{ scale: 1 }}
                                transition={{ delay: ADDED_DELAY, duration: 0.4, ease: EASE }}
                                className="px-1 text-xs text-black min-w-[12px] text-center"
                            >
                                {item.quantity}
                            </motion.span>
                            <button type="button" onClick={() => onUpdateQuantity(item.quantity + 1)} className="px-2 py-0.5 text-[#828283] hover:text-black text-xs">+</button>
                        </div>
                    </div>
                    <p className="text-xs text-black pt-1">{(item.priceNumber * item.quantity).toLocaleString()} VND</p>
                </div>
                <button onClick={() => onRemove()} className="text-[#828283] hover:text-red-400 text-xs uppercase tracking-tighter">Remove</button>
            </div>
        </motion.div>
    )
}

export default function CartDrawer() {
    const router = useRouter()
    const pathname = usePathname()
    const { cartItems, totalCartPrice, totalCartCount, removeItem, updateQuantity, isOpenCart, setIsOpenCart, lastAdded, isMounted } = useCart()

    // ⛔ Nếu đang ở trang checkout, tuyệt đối không render Pop-up giỏ hàng này
    const isVisible = isOpenCart && pathname !== '/checkout'

    return (
        <MotionConfig reducedMotion="user">
            <AnimatePresence>
                {isVisible && (
                    <motion.div
                        key="cart-drawer"
                        variants={drawerVariants}
                        initial="closed"
                        animate="open"
                        exit="closed"
                        className={`${storeFont.className} font-medium fixed inset-0 z-50 flex justify-end overflow-hidden`}
                    >
                        {/* Lớp nền mờ */}
                        <motion.div variants={backdropVariants} className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setIsOpenCart(false)} />
                        
                        {/* Khung nội dung giỏ hàng */}
                        <motion.div variants={panelVariants} className="w-full max-w-md bg-white border-l border-[#e5e5e5] h-full flex flex-col justify-between p-6 relative z-10 shadow-2xl">
                            
                            {/* TOP HEADER */}
                            <div className="flex items-center justify-between pb-4 border-b border-[#e5e5e5] mb-6">
                                <h2 className="text-xs tracking-[0.05em] text-black uppercase">
                                    {`Cart (${isMounted ? totalCartCount : 0})`}
                                </h2>
                                <button 
                                    onClick={() => setIsOpenCart(false)} 
                                    className="text-[#828283] hover:text-black text-xs tracking-[0.05em] uppercase"
                                >
                                    Close
                                </button>
                            </div>

                            {/* THÂN GIỎ HÀNG (SCROLLABLE DYNAMIC REGION) */}
                            <div className="relative flex-1 overflow-y-auto overflow-x-hidden pr-1 scrollbar-none">
                                <AnimatePresence>
                                    {isMounted && cartItems.map((item, index) => {
                                        const key = cartItemKey(item)
                                        return (
                                            <CartRow
                                                key={key}
                                                item={item}
                                                addedSeq={lastAdded?.key === key ? lastAdded.seq : undefined}
                                                onUpdateQuantity={(quantity) => updateQuantity(index, quantity)}
                                                onRemove={() => removeItem(index)}
                                            />
                                        )
                                    })}
                                </AnimatePresence>
                                {isMounted && cartItems.length === 0 && (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: 0.2, duration: 0.3 }}
                                        className="py-20 text-center border border-dashed border-[#e5e5e5]"
                                    >
                                        <p className="text-xs text-[#828283] uppercase tracking-[0.05em]">Cart is empty</p>
                                    </motion.div>
                                )}
                            </div>

                            {/* BOTTOM CONTROL FOOTER */}
                            {isMounted && cartItems.length > 0 && (
                                <div className="pt-4 border-t border-[#e5e5e5] mt-4 bg-white space-y-4">
                                    <div className="flex justify-between items-center text-xs ">
                                        <span className="text-[#828283] uppercase tracking-[0.05em]">SUBTOTAL:</span>
                                        <span className="text-black ">VND {totalCartPrice.toLocaleString()}</span>
                                    </div>

                                    <button 
                                        type="button"
                                        onClick={() => {
                                            setIsOpenCart(false);
                                            router.push('/checkout');
                                        }}
                                        className="w-full bg-black text-white py-4 text-xs tracking-[0.05em] uppercase hover:bg-[#333] transition-colors text-center block"
                                    >
                                        PROCEED TO CHECKOUT
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </MotionConfig>
    )
}

'use client'

import React from 'react'
import { useCart } from './CartProvider'
import { useRouter, usePathname } from 'next/navigation'
import { storeFont } from './fonts'

export default function CartDrawer() {
    const router = useRouter()
    const pathname = usePathname()
    const { cartItems, totalCartPrice, totalCartCount, removeItem, updateQuantity, isOpenCart, setIsOpenCart, isMounted } = useCart()

    // ⛔ Nếu đang ở trang checkout, tuyệt đối không render Pop-up giỏ hàng này
    if (pathname === '/checkout' || !isOpenCart) return null

    return (
        <div className={`${storeFont.className} font-medium fixed inset-0 z-50 flex justify-end animate-fade-in`}>
            {/* Lớp nền mờ */}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity" onClick={() => setIsOpenCart(false)}></div>
            
            {/* Khung nội dung giỏ hàng */}
            <div className="w-full max-w-md bg-white border-l border-[#e5e5e5] h-full flex flex-col justify-between p-6 relative z-10 shadow-2xl">
                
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
                <div className="flex-1 overflow-y-auto pr-1 space-y-6 scrollbar-none">
                    {isMounted && cartItems.length > 0 ? (
                        <div className="flex flex-col space-y-4">
                            {cartItems.map((item, index) => (
                                <div key={`${item.id}-${item.size}-${index}`} className="flex items-start gap-4 bg-white p-3 border border-[#e5e5e5]">
                                    <div className="w-16 aspect-[4/5] border border-[#e5e5e5] shrink-0 overflow-hidden bg-[#f7f7f7]">
                                        <img src={item.image} alt={item.name} className="w-full h-full object-cover filter brightness-95" />
                                    </div>
                                    <div className="flex-1 min-w-0 flex flex-col space-y-1">
                                        <h4 className="text-xs tracking-[0.05em] text-black truncate uppercase">{item.name}</h4>
                                        <p className="text-xs text-[#555]">SIZE: <span className="text-black ">{item.size}</span></p>
                                        
                                        <div className="flex items-center space-x-2 mt-1">
                                            <span className="text-xs text-[#828283]">QTY:</span>
                                            <div className="flex items-center border border-[#e5e5e5] bg-white">
                                                <button type="button" onClick={() => updateQuantity(index, item.quantity - 1)} className="px-2 py-0.5 text-[#828283] hover:text-black text-xs">-</button>
                                                <span className="px-1 text-xs text-black min-w-[12px] text-center">{item.quantity}</span>
                                                <button type="button" onClick={() => updateQuantity(index, item.quantity + 1)} className="px-2 py-0.5 text-[#828283] hover:text-black text-xs">+</button>
                                            </div>
                                        </div>
                                        <p className="text-xs text-black pt-1">{(item.priceNumber * item.quantity).toLocaleString()} VND</p>
                                    </div>
                                    <button onClick={() => removeItem(index)} className="text-[#828283] hover:text-red-400 text-xs uppercase tracking-tighter">Remove</button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-20 text-center border border-dashed border-[#e5e5e5]">
                            <p className="text-xs text-[#828283] uppercase tracking-[0.05em]">Cart is empty</p>
                        </div>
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
            </div>
        </div>
    )
}
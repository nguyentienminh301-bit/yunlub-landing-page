'use client'

import { useRef } from 'react'
import type { SizeTable } from '../catalog'

export default function SizeGuide({ tables, showShortsDiagram }: { tables: SizeTable[]; showShortsDiagram: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="shrink-0 uppercase underline underline-offset-2 hover:opacity-60"
      >
        Size guide
      </button>

      <dialog
        ref={dialog}
        aria-label="Size guide"
        // Bấm ra vùng nền mờ thì đóng
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl bg-white text-black backdrop:bg-black/40"
      >
        <div className="p-5 md:p-8">
          <div className="flex justify-between mb-6 uppercase">
            <h2>Size guide</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="uppercase hover:opacity-60">
              Close
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {tables.map((table) => (
              <div key={table.title}>
                <p className="mb-2 text-[#828283]">{table.title}</p>
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-[#f2f2f2] uppercase">
                      {table.head.map((label) => (
                        <th key={label} className="p-2 font-medium">{label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row) => (
                      <tr key={row[0]} className="border-b border-[#e5e5e5]">
                        {row.map((cell, i) => (
                          <td key={i} className="p-2">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-5">
            {showShortsDiagram && (
              <svg viewBox="0 0 100 100" aria-hidden="true" className="w-28 shrink-0 bg-[#f7f7f7] fill-none stroke-[#828283]">
                <path d="M 25,25 Q 50,28 75,25 L 72,32 Q 50,35 28,32 Z" />
                <path d="M 25,25 L 15,80 L 45,85 L 50,60 L 55,85 L 85,80 L 75,25" />
                <path d="M 25,15 L 75,15 M 25,15 L 29,12 M 25,15 L 29,18 M 75,15 L 71,12 M 75,15 L 71,18" />
                <g className="fill-black stroke-none text-[6px]" textAnchor="middle">
                  <text x="50" y="22">WIDTH</text>
                  <text x="86" y="55" transform="rotate(78, 86, 55)">LENGTH</text>
                  <text x="30" y="93">BOTTOM</text>
                </g>
              </svg>
            )}
            <div className="text-[#828283] space-y-1">
              <p>Bảng size mang tính chất tham khảo dựa trên form dáng tiêu chuẩn.</p>
              <p>Vui lòng liên hệ trực tiếp với shop để được hỗ trợ tư vấn số đo chính xác nhất theo trạng thái cơ thể của bạn.</p>
            </div>
          </div>
        </div>
      </dialog>
    </>
  )
}

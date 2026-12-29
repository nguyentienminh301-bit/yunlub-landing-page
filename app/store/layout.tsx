import type { Metadata } from "next";
import { storeFont } from "../fonts";
import StoreHeader from "./StoreHeader";
import StoreFooter from "./StoreFooter";
import ProductsProvider from "./ProductsProvider";

export const metadata: Metadata = {
  title: "YUNLUB GALLERY • STORE",
  description: "Official Drop Portal",
};

export default function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={`${storeFont.className} bg-white text-black text-xs font-medium min-h-screen flex flex-col antialiased selection:bg-black selection:text-white`}
    >
      <ProductsProvider>
        <StoreHeader />
        <main className="flex-1">{children}</main>
      </ProductsProvider>
      <StoreFooter />
    </div>
  );
}

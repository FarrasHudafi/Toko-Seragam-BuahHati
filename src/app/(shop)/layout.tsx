import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import SearchPanel from "@/components/SearchPanel";
import SideDiscountTab from "@/components/SideDiscountTab";
import WishlistFab from "@/components/WishlistFab";
import ScrollEffects from "@/components/ScrollEffects";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { ScrollProgress } from "@/components/motion/ScrollProgress";

/**
 * Storefront layout: everything that belongs to the public shop experience.
 * The /admin segment has its own dashboard shell and never sees these pieces.
 */
export default function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <SmoothScroll smooth>
      <ScrollProgress />
      <Header />
      <SearchPanel />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <SideDiscountTab />
      <WishlistFab />
      <ScrollEffects />
    </SmoothScroll>
  );
}
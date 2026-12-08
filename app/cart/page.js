
import Link from "next/link";
import CartPage from "@/components/cart-page";
import "./cart.css";

export const metadata = {
  title: "Your Cart | OnionFrys",
};

export default function Page() {
  return (
    <main className="cart-route">
      <header className="cart-route-header">
        <Link href="/" className="cart-route-brand">
          onion<span>frys.</span>
        </Link>

        <nav>
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/digital">Digital</Link>
          <Link href="/compare">Compare</Link>
          <Link href="/account">Account</Link>
          <Link href="/account/wishlist">Wishlist</Link>
        </nav>
      </header>

      <CartPage />

      <footer className="cart-route-footer">
        <p>© {new Date().getFullYear()} OnionFrys</p>
        <nav>
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/digital">Digital Products</Link>
          <Link href="/account">Account</Link>
          <Link href="/account/wishlist">Wishlist</Link>
        </nav>
      </footer>
    </main>
  );
}

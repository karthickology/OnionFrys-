
import Link from "next/link";
import "./digital.css";

export const metadata = {
  title: "Digital Products | OnionFrys",
  description:
    "Discover digital products, creative resources and useful tools.",
};

function DigitalHeader() {
  return (
    <header className="digital-site-header">
      <Link href="/" className="digital-site-brand">
        onion<span>frys.</span>
      </Link>

      <nav aria-label="Main navigation">
        <Link href="/">Home</Link>
        <Link href="/products">Shop</Link>
        <Link href="/digital">Digital</Link>
        <Link href="/compare">Compare</Link>
        <Link href="/account">Account</Link>
        <Link href="/account/wishlist">Wishlist</Link>
        <Link href="/cart">Cart</Link>
      </nav>
    </header>
  );
}

function DigitalFooter() {
  return (
    <footer className="digital-site-footer">
      <div>
        <Link href="/" className="digital-site-brand">
          onion<span>frys.</span>
        </Link>
        <p>Good things. Odd energy.</p>
      </div>

      <nav aria-label="Footer navigation">
        <Link href="/">Home</Link>
        <Link href="/products">Shop</Link>
        <Link href="/digital">Digital Products</Link>
        <Link href="/account">Account</Link>
        <Link href="/account/wishlist">Wishlist</Link>
        <Link href="/cart">Cart</Link>
      </nav>

      <span>© {new Date().getFullYear()} OnionFrys</span>
    </footer>
  );
}

export default function DigitalLayout({ children }) {
  return (
    <div className="digital-store">
      <DigitalHeader />
      {children}
      <DigitalFooter />
    </div>
  );
}


import Link from "next/link";

function FooterLogo() {
  return (
    <Link
      href="/"
      className="of-footer-logo"
      aria-label="OnionFrys home"
    >
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 5 C15 13 9 17 9 25 C9 32 14 36 20 36 C26 36 31 32 31 25 C31 17 25 13 20 5Z" />
        <path d="M20 6 C18 1 18 1 18 1 M20 7 C23 2 25 2 25 2 M20 7 C14 3 12 4 12 4" />
        <path d="M20 12 C16 18 14 21 14 26 C14 30 16 33 20 34 C24 33 26 30 26 26 C26 21 24 18 20 12Z" />
      </svg>

      <span>
        Onion<span>Frys</span>
      </span>
    </Link>
  );
}

export default function SiteFooter() {
  return (
    <footer className="of-footer">
      <div className="of-footer-main">

        {/* Brand */}
        <div className="of-footer-brand">
          <FooterLogo />

          <p>
            More than a store.
            <br />
            A little happier everyday.
          </p>

          <div
            className="of-footer-socials"
            aria-label="Social media"
          >
            <span aria-label="Instagram">◎</span>
            <span aria-label="TikTok">♪</span>
            <span aria-label="YouTube">▶</span>
            <span aria-label="Pinterest">℘</span>
          </div>
        </div>

        {/* Shop */}
        <div className="of-footer-column">
          <h3>Shop</h3>
          <Link href="/products">Products</Link>
          <Link href="/products">Categories</Link>
          <Link href="/products?sort=newest">New Arrivals</Link>
          <Link href="/products?sort=featured">Best Sellers</Link>
        </div>

        {/* About */}
        <div className="of-footer-column">
          <h3>About</h3>
          <Link href="/#about">Our Story</Link>
          <Link href="/#about">Sustainability</Link>
          <Link href="/#about">Blog</Link>
          <Link href="/#about">Contact</Link>
        </div>

        {/* Support */}
        <div className="of-footer-column">
          <h3>Support</h3>
          <Link href="/account">FAQs</Link>
          <Link href="/account">Shipping</Link>
          <Link href="/account">Returns</Link>
          <Link href="/account">Track Order</Link>
        </div>

        {/* Newsletter */}
        <div className="of-footer-newsletter">
          <h3>Join our vibe</h3>

          <p>Get the latest drops &amp; offers.</p>

          <div className="of-footer-newsletter-form">
            <input
              type="email"
              placeholder="Your email address"
              aria-label="Your email address"
              disabled
            />

            <button
              type="button"
              disabled
              aria-label="Newsletter signup"
            >
              &gt;
            </button>
          </div>

          <small>
            Newsletter signup will be available soon.
          </small>
        </div>

      </div>

      {/* Bottom footer */}
      <div className="of-footer-bottom">
        <span>
          © {new Date().getFullYear()} OnionFrys. All rights reserved.
        </span>

        <div>
          <span>Privacy Policy</span>
          <span className="of-footer-separator">|</span>
          <span>Terms of Service</span>
        </div>
      </div>
    </footer>
  );
}


"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function HomePromotions({ promotions = [] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (promotions.length <= 1) return;

    const timer = setInterval(() => {
      setActive((current) => (current + 1) % promotions.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [promotions.length]);

  const hasPromotions = promotions.length > 0;
  const currentIndex = hasPromotions ? active % promotions.length : 0;
  const promotion = hasPromotions ? promotions[currentIndex] : null;

  const destination = promotion?.destination_url || "/products";
  const isExternal = /^https?:\/\//i.test(destination);

  return (
    <>
      {hasPromotions && (
        <section
          className="home-promo promo-green"
          aria-label="OnionFrys promotions"
        >
          <div className="home-promo-content">
            <span className="home-promo-eyebrow">
              ONIONFRYS / FEATURED PROMOTION
            </span>

            <h1>{promotion.title}</h1>

            <p>
              Discover something different. Explore our latest collection
              and find something worth making yours.
            </p>

            {isExternal ? (
              <a
                className="home-promo-button"
                href={destination}
                target="_blank"
                rel="noopener noreferrer"
              >
                {promotion.button_label || "Explore promotion"}
                <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <Link className="home-promo-button" href={destination}>
                {promotion.button_label || "Explore promotion"}
                <span aria-hidden="true">↗</span>
              </Link>
            )}

            {promotions.length > 1 && (
              <div className="home-promo-controls">
                <button
                  type="button"
                  aria-label="Previous promotion"
                  onClick={() =>
                    setActive(
                      (current) =>
                        (current - 1 + promotions.length) % promotions.length
                    )
                  }
                >
                  ←
                </button>

                <span>
                  {currentIndex + 1} <span aria-hidden="true">/</span>{" "}
                  {promotions.length}
                </span>

                <button
                  type="button"
                  aria-label="Next promotion"
                  onClick={() =>
                    setActive((current) => (current + 1) % promotions.length)
                  }
                >
                  →
                </button>
              </div>
            )}
          </div>

          {isExternal ? (
            <a
              href={destination}
              className="home-promo-image home-promo-art"
              aria-label={`View ${promotion.title}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {promotion.image_url && (
                <img src={promotion.image_url} alt={promotion.title} />
              )}
              <span className="home-promo-image-label">
                DISCOVER THE DIFFERENCE
              </span>
            </a>
          ) : (
            <Link
              href={destination}
              className="home-promo-image home-promo-art"
              aria-label={`View ${promotion.title}`}
            >
              {promotion.image_url && (
                <img src={promotion.image_url} alt={promotion.title} />
              )}
              <span className="home-promo-image-label">
                DISCOVER THE DIFFERENCE
              </span>
            </Link>
          )}
        </section>
      )}

      <section className="home-shopping-paths" aria-label="Explore OnionFrys">
        <div className="home-shopping-heading">
          <span>THE ONIONFRYS EXPERIENCE</span>
          <h2>Two ways to discover something different.</h2>
        </div>

        <div className="home-shopping-grid">
          <Link
            href="/products"
            className="home-shopping-card home-shopping-physical"
          >
            <span className="home-shopping-index">01 / PHYSICAL</span>

            <div className="home-shopping-card-content">
              <span className="home-shopping-kicker">MADE TO BE YOURS</span>
              <h3>Physical products<span>.</span></h3>
              <p>
                Discover useful finds, distinctive accessories and products
                made for everyday life.
              </p>
              <span className="home-shopping-link">
                Shop physical products <span aria-hidden="true">↗</span>
              </span>
            </div>

            <span className="home-shopping-orbit" aria-hidden="true">
              OF
            </span>
          </Link>

          <Link
            href="/digital"
            className="home-shopping-card home-shopping-digital"
          >
            <span className="home-shopping-index">02 / DIGITAL</span>

            <div className="home-shopping-card-content">
              <span className="home-shopping-kicker">INSTANTLY ACCESSIBLE</span>
              <h3>Digital products<span>.</span></h3>
              <p>
                Explore digital resources, creative tools and downloads
                designed to move ideas forward.
              </p>
              <span className="home-shopping-link">
                Explore digital products <span aria-hidden="true">↗</span>
              </span>
            </div>

            <span className="home-shopping-orbit" aria-hidden="true">
              DX
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}

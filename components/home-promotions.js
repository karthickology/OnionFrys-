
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

  if (!promotions.length) return null;

  const currentIndex = active % promotions.length;
  const promotion = promotions[currentIndex];

  const isExternal = /^https?:\/\//i.test(promotion.destination_url);

  const destination = promotion.destination_url || "/products";

  return (
    <section
      className="home-promo promo-green"
      aria-label="OnionFrys promotions"
    >
      <div className="home-promo-content">
        <span className="home-promo-eyebrow">
          ONIONFRYS PROMOTION
        </span>

        <h1>
          {promotion.title}
        </h1>

        <p>
          Discover something different. Explore this promotion.
        </p>

        {isExternal ? (
          <a
            className="home-promo-button"
            href={destination}
            target="_blank"
            rel="noopener noreferrer"
          >
            {promotion.button_label || "Shop now"}
            <span aria-hidden="true">→</span>
          </a>
        ) : (
          <Link className="home-promo-button" href={destination}>
            {promotion.button_label || "Shop now"}
            <span aria-hidden="true">→</span>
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
              {currentIndex + 1} / {promotions.length}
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
          <img
            src={promotion.image_url}
            alt={promotion.title}
          />
        </a>
      ) : (
        <Link
          href={destination}
          className="home-promo-image home-promo-art"
          aria-label={`View ${promotion.title}`}
        >
          <img
            src={promotion.image_url}
            alt={promotion.title}
          />
        </Link>
      )}
    </section>
  );
}

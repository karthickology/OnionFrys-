
"use client";

import { useState } from "react";

export default function ProductImageGallery({
  images = [],
  productName,
  fallbackIcon = "🛍️",
  isFeatured = false,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectedImage = images[selectedIndex] ?? images[0] ?? null;

  return (
    <div className="product-gallery">
      <div className="product-gallery-main">
        {selectedImage?.url ? (
          <img
            src={selectedImage.url}
            alt={selectedImage.alt || productName}
            className="product-gallery-main-image"
          />
        ) : (
          <div className="product-gallery-placeholder">
            <span>{fallbackIcon}</span>
            <small>ONIONFRYS OBJECT</small>
          </div>
        )}

        {isFeatured && (
          <span className="product-gallery-badge">
            Featured product
          </span>
        )}

        {images.length > 1 && (
          <span className="product-gallery-counter">
            {selectedIndex + 1} / {images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div
          className="product-gallery-thumbnails"
          aria-label="Product images"
        >
          {images.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              className={`product-gallery-thumbnail ${
                selectedIndex === index ? "is-active" : ""
              }`}
              onClick={() => setSelectedIndex(index)}
              aria-label={`View product image ${index + 1}`}
              aria-pressed={selectedIndex === index}
            >
              <img
                src={image.url}
                alt={image.alt || `${productName} image ${index + 1}`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

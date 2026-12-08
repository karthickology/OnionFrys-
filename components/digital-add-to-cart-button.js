
"use client";

import { useState } from "react";
import { addCartItem } from "@/lib/cart-storage";

export default function DigitalAddToCartButton({ product }) {
  const [added, setAdded] = useState(false);

  function handleAddToCart() {
    addCartItem({
      itemType: "digital",
      digitalProductId: product.id,
      name: product.title,
      title: product.title,
      slug: product.slug,
      price: Number(product.price),
      currency: product.currency || "USD",
      imageUrl: product.cover_image_url || "",
      imageAlt: product.title,
    });

    setAdded(true);
  }

  return (
    <button
      type="button"
      className="digital-add-to-cart-button"
      onClick={handleAddToCart}
    >
      {added ? "Added to cart ✓" : "Add to cart"}
    </button>
  );
}

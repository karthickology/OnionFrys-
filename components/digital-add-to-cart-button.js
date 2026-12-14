
"use client";

import { useState } from "react";
import { addCartItem } from "@/lib/cart-storage";
import {
  formatEcommerceItem,
  trackEcommerce,
} from "@/lib/data-layer";
import {
  getProductExperimentAssignment,
} from "@/lib/ab-testing";

export default function DigitalAddToCartButton({
  product,
  experiment = null,
}) {
  const [added, setAdded] = useState(false);

  function handleAddToCart() {
    const assignment = experiment
      ? getProductExperimentAssignment(experiment)
      : null;

    const experimentAssignment = assignment
      ? {
          experimentId: assignment.experimentId,
          experimentName: assignment.experimentName,
          productId: assignment.productId,
          productType: assignment.productType,
          variant: {
            variant_key: assignment.variant?.variant_key || "",
          },
          enrolled: Boolean(assignment.enrolled),
        }
      : null;

    const item = {
      itemType: "digital",
      digitalProductId: product.id,
      productId: product.id,
      name: product.title,
      title: product.title,
      slug: product.slug,
      price: Number(product.price),
      currency: product.currency || "USD",
      imageUrl: product.cover_image_url || "",
      imageAlt: product.title,
      experimentAssignment,
    };

    addCartItem(item);

    trackEcommerce("add_to_cart", {
      currency: item.currency,
      value: item.price,
      items: [formatEcommerceItem(item, 1)],
      experimentAssignment,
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

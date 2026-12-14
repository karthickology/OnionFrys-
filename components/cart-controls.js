
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  addCartItem,
  cartEventName,
  readCart,
} from "@/lib/cart-storage";
import {
  formatEcommerceItem,
  trackEcommerce,
} from "@/lib/data-layer";
import {
  getProductExperimentAssignment,
} from "@/lib/ab-testing";

function getStoredExperimentAssignment(experiment) {
  const assignment = experiment
    ? getProductExperimentAssignment(experiment)
    : null;

  if (!assignment) return null;

  return {
    experimentId: assignment.experimentId,
    experimentName: assignment.experimentName,
    productId: assignment.productId,
    productType: assignment.productType,
    variant: {
      variant_key: assignment.variant?.variant_key || "",
    },
    enrolled: Boolean(assignment.enrolled),
  };
}

export function AddToCartButton({
  product,
  experiment = null,
  className = "",
}) {
  const [added, setAdded] = useState(false);

  const canAdd =
    Boolean(product?.variantId) &&
    Number(product?.stock) > 0;

  function handleAdd() {
    if (!canAdd) return;

    const experimentAssignment =
      getStoredExperimentAssignment(experiment);

    const item = {
      productId: product.id,
      variantId: product.variantId,
      name: product.name,
      slug: product.slug,
      sku: product.sku || "",
      price: Number(product.price),
      currency: product.currency || "USD",
      imageUrl: product.image?.url || "",
      imageAlt: product.image?.alt || product.name,
      stock: Number(product.stock),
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
    <div className="add-to-cart-area">
      <button
        type="button"
        className={`cart-add-button ${className}`}
        onClick={handleAdd}
        disabled={!canAdd}
      >
        {!product?.variantId
          ? "Unavailable"
          : Number(product?.stock) <= 0
            ? "Out of stock"
            : added
              ? "Added to cart ✓"
              : "Add to cart"}
      </button>

      {added && (
        <div className="add-cart-confirmation">
          <span>✓ Added to your cart</span>
          <Link href="/cart">View cart →</Link>
        </div>
      )}
    </div>
  );
}

export function CartLink({ className = "" }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const refresh = () => {
      setCount(
        readCart().reduce(
          (sum, item) => sum + Number(item.quantity || 0),
          0
        )
      );
    };

    refresh();

    const eventName = cartEventName();

    window.addEventListener(eventName, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(eventName, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <Link href="/cart" className={`cart-link ${className}`}>
      Cart ({count})
    </Link>
  );
}


"use client";

const CART_KEY = "onionfrys_cart_v1";
const EVENT_NAME = "onionfrys-cart-updated";

export function readCart() {
  if (typeof window === "undefined") return [];

  try {
    const cart = JSON.parse(
      window.localStorage.getItem(CART_KEY) || "[]"
    );

    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

export function writeCart(items) {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(
    CART_KEY,
    JSON.stringify(items)
  );

  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export function addCartItem(product) {
  const cart = readCart();

  const existing = cart.find(
    (item) => item.variantId === product.variantId
  );

  let updatedCart;

  if (existing) {
    updatedCart = cart.map((item) =>
      item.variantId === product.variantId
        ? {
            ...item,
            stock: Number(product.stock),
            quantity: Math.min(
              Number(item.quantity || 0) + 1,
              Number(product.stock)
            ),
          }
        : item
    );
  } else {
    updatedCart = [
      ...cart,
      {
        ...product,
        quantity: 1,
      },
    ];
  }

  writeCart(updatedCart);
  return updatedCart;
}

export function updateCartItem(variantId, quantity) {
  const updatedCart = readCart()
    .map((item) => {
      if (item.variantId !== variantId) return item;

      const stock = Number(item.stock);
      const requestedQuantity = Math.floor(Number(quantity));

      if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
        return null;
      }

      return {
        ...item,
        quantity: Math.min(
          requestedQuantity,
          Number.isFinite(stock) && stock > 0
            ? stock
            : requestedQuantity
        ),
      };
    })
    .filter(Boolean);

  writeCart(updatedCart);
  return updatedCart;
}

export function removeCartItem(variantId) {
  const updatedCart = readCart().filter(
    (item) => item.variantId !== variantId
  );

  writeCart(updatedCart);
  return updatedCart;
}

export function cartEventName() {
  return EVENT_NAME;
}

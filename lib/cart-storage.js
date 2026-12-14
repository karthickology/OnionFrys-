
"use client";

const CART_KEY = "onionfrys_cart_v1";
const EVENT_NAME = "onionfrys-cart-updated";

export function getCartItemKey(item) {
  if (item?.variantId) return item.variantId;
  if (item?.digitalProductId) return `digital:${item.digitalProductId}`;
  return item?.cartItemId || "";
}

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

  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export function addCartItem(product) {
  const cart = readCart();
  const productKey = getCartItemKey(product);

  if (!productKey) return cart;

  const existing = cart.find(
    (item) => getCartItemKey(item) === productKey
  );

  let updatedCart;

  if (existing) {
    updatedCart = cart.map((item) => {
      if (getCartItemKey(item) !== productKey) return item;

      const nextQuantity = Number(item.quantity || 0) + 1;

      return {
        ...item,
        ...product,
        quantity: item.digitalProductId
          ? Math.min(nextQuantity, 20)
          : Math.min(
              nextQuantity,
              Number(product.stock || item.stock || 1)
            ),
      };
    });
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

export function updateCartItem(itemKey, quantity) {
  const updatedCart = readCart()
    .map((item) => {
      if (getCartItemKey(item) !== itemKey) return item;

      const requestedQuantity = Math.floor(Number(quantity));

      if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
        return null;
      }

      if (item.digitalProductId) {
        return {
          ...item,
          quantity: Math.min(requestedQuantity, 20),
        };
      }

      const stock = Number(item.stock);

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

export function removeCartItem(itemKey) {
  const updatedCart = readCart().filter(
    (item) => getCartItemKey(item) !== itemKey
  );

  writeCart(updatedCart);
  return updatedCart;
}

export function cartEventName() {
  return EVENT_NAME;
}

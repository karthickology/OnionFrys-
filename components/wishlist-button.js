
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleWishlist } from "@/app/account/wishlist/actions";

export default function WishlistButton({
  productId,
  initialSaved = false,
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const router = useRouter();

  function handleClick() {
    setMessage("");

    startTransition(async () => {
      const result = await toggleWishlist(productId);

      if (!result.success) {
        setMessage(result.error || "Unable to update wishlist.");
        return;
      }

      setSaved(result.saved);
      router.refresh();
    });
  }

  return (
    <div className="wishlist-button-area">
      <button
        type="button"
        className={`wishlist-button ${saved ? "is-saved" : ""}`}
        onClick={handleClick}
        disabled={pending}
        aria-pressed={saved}
      >
        {pending
          ? "Updating..."
          : saved
            ? "♥ Saved to wishlist"
            : "♡ Add to wishlist"}
      </button>

      {message && (
        <p className="wishlist-button-message">{message}</p>
      )}
    </div>
  );
}

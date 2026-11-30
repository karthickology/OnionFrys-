
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  createPromotion,
  updatePromotion,
} from "@/app/admin/promotions/actions";

const BUCKET = "promotion-images";

function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function toIso(value) {
  return value ? new Date(value).toISOString() : null;
}

export default function AdminPromotionForm({ promotion = null }) {
  const router = useRouter();
  const isEditing = Boolean(promotion);

  const [title, setTitle] = useState(promotion?.title || "");
  const [destinationUrl, setDestinationUrl] = useState(
    promotion?.destination_url || ""
  );
  const [buttonLabel, setButtonLabel] = useState(
    promotion?.button_label || "Shop now"
  );
  const [status, setStatus] = useState(promotion?.status || "draft");
  const [sortOrder, setSortOrder] = useState(
    String(promotion?.sort_order ?? 0)
  );
  const [startsAt, setStartsAt] = useState(
    toLocalInput(promotion?.starts_at)
  );
  const [endsAt, setEndsAt] = useState(toLocalInput(promotion?.ends_at));
  const [imagePath, setImagePath] = useState(promotion?.image_path || "");
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const supabase = createClient();

  const existingImageUrl = imagePath && supabase
    ? supabase.storage.from(BUCKET).getPublicUrl(imagePath).data.publicUrl
    : "";

  function handleFileChange(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setMessage("Please select an image file.");
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setMessage("Image must be 5 MB or smaller.");
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!supabase) {
      setMessage("Supabase is not configured.");
      return;
    }

    if (!file && !imagePath) {
      setMessage("Please upload a poster image.");
      return;
    }

    setBusy(true);

    try {
      let finalImagePath = imagePath;

      if (file) {
        const safeName = file.name
          .toLowerCase()
          .replace(/[^a-z0-9.-]/g, "-");

        finalImagePath = `promotions/${crypto.randomUUID()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(finalImagePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type,
          });

        if (uploadError) throw uploadError;
      }

      const payload = {
        title,
        image_path: finalImagePath,
        destination_url: destinationUrl,
        button_label: buttonLabel,
        status,
        sort_order: Number(sortOrder),
        starts_at: toIso(startsAt),
        ends_at: toIso(endsAt),
      };

      const result = isEditing
        ? await updatePromotion(promotion.id, payload)
        : await createPromotion(payload);

      if (!result?.success) {
        throw new Error(result?.message || "Could not save promotion.");
      }

      router.push("/admin/promotions");
      router.refresh();
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-gray-100";
  const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-gray-900">Promotion details</h2>
          <p className="mt-1 text-sm text-gray-500">
            Add the campaign name and the poster customers will see.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-5">
            <div>
              <label className={labelClass}>Promotion title *</label>
              <input
                className={inputClass}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Summer collection"
                required
              />
            </div>

            <div>
              <label className={labelClass}>Destination URL *</label>
              <input
                className={inputClass}
                value={destinationUrl}
                onChange={(e) => setDestinationUrl(e.target.value)}
                placeholder="/collections/summer or https://example.com"
                required
              />
              <p className="mt-1.5 text-xs text-gray-500">
                Where customers go when they click the promotion.
              </p>
            </div>

            <div>
              <label className={labelClass}>Button label</label>
              <input
                className={inputClass}
                value={buttonLabel}
                onChange={(e) => setButtonLabel(e.target.value)}
                placeholder="Shop now"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Poster image *</label>
            <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 text-center transition hover:border-gray-500 hover:bg-gray-100">
              {preview || existingImageUrl ? (
                <img
                  src={preview || existingImageUrl}
                  alt="Promotion poster preview"
                  className="h-64 w-full object-contain"
                />
              ) : (
                <div className="p-6">
                  <span className="text-3xl text-gray-400">＋</span>
                  <p className="mt-3 text-sm font-medium text-gray-700">
                    Upload poster image
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    PNG, JPG or WebP · Maximum 5 MB
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
            {file && (
              <p className="mt-2 text-xs text-gray-500">
                Selected: {file.name}
              </p>
            )}
            {imagePath && !file && (
              <p className="mt-2 text-xs text-green-700">
                Existing poster image will be retained.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900">Campaign schedule</h2>
        <p className="mt-1 text-sm text-gray-500">
          Choose when this promotion should appear on the homepage.
        </p>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>Start date and time</label>
            <input
              type="datetime-local"
              className={inputClass}
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
            <p className="mt-1 text-xs text-gray-500">
              Leave empty to start immediately.
            </p>
          </div>

          <div>
            <label className={labelClass}>End date and time</label>
            <input
              type="datetime-local"
              className={inputClass}
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
            <p className="mt-1 text-xs text-gray-500">
              Leave empty for no end date.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900">Publishing settings</h2>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>Publication status</label>
            <select
              className={inputClass}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Display order</label>
            <input
              type="number"
              min="0"
              step="1"
              className={inputClass}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
            <p className="mt-1 text-xs text-gray-500">
              Lower numbers appear first.
            </p>
          </div>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/admin/promotions")}
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          disabled={busy}
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-gray-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Saving..." : isEditing ? "Save changes" : "Create promotion"}
        </button>
      </div>
    </form>
  );
}

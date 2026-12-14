"use client";

import { useEffect, useRef } from "react";
import {
  formatEcommerceItem,
  pushDataLayerEvent,
  trackEcommerce,
} from "@/lib/data-layer";
import {
  getProductExperimentAssignment,
  getProductExperimentDetails,
} from "@/lib/ab-testing";

export function ProductViewTracker({
  product,
  experiment = null,
}) {
  const trackedProductId = useRef(null);
  const exposedExperimentIds = useRef(new Set());

  useEffect(() => {
    if (!product?.id) return;

    const currentAssignment = experiment
      ? getProductExperimentAssignment(experiment)
      : null;

    if (trackedProductId.current !== product.id) {
      trackedProductId.current = product.id;

      trackEcommerce("view_item", {
        currency: product.currency || "USD",
        value: Number(product.price || 0),
        items: [
          formatEcommerceItem(
            {
              ...product,
              experimentAssignment: currentAssignment,
            },
            1
          ),
        ],
        experimentAssignment: currentAssignment,
      });
    }

    if (
      currentAssignment?.enrolled &&
      !exposedExperimentIds.current.has(
        currentAssignment.experimentId
      )
    ) {
      exposedExperimentIds.current.add(
        currentAssignment.experimentId
      );

      pushDataLayerEvent("experiment_exposure", {
        ...getProductExperimentDetails(currentAssignment),
        item_id: String(product.id),
        item_name: product.name || product.title || "",
      });
    }
  }, [product, experiment]);

  return null;
}


"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatEcommerceItem,
  pushDataLayerEvent,
  trackEcommerce,
} from "@/lib/data-layer";
import {
  getProductExperimentAssignment,
} from "@/lib/ab-testing";

export function ProductViewTracker({ product, experiment = null }) {
  const trackedProductId = useRef(null);
  const exposedExperimentIds = useRef(new Set());
  const [assignment, setAssignment] = useState(null);

  useEffect(() => {
    if (!product?.id) return;

    const currentAssignment = experiment
      ? getProductExperimentAssignment(experiment)
      : null;

    setAssignment(currentAssignment);

    if (trackedProductId.current !== product.id) {
      trackedProductId.current = product.id;

      trackEcommerce("view_item", {
        currency: product.currency || "USD",
        value: Number(product.price || 0),
        items: [formatEcommerceItem(product, 1)],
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
        experiment_id: currentAssignment.experimentId,
        experiment_name: currentAssignment.experimentName,
        experiment_variant:
          currentAssignment.variant?.variant_key || "",
        experiment_product_id: currentAssignment.productId,
        experiment_product_type: currentAssignment.productType,
        experiment_enrolled: true,
        item_id: String(product.id),
        item_name: product.name || product.title || "",
      });
    }
  }, [product, experiment]);

  return null;
}

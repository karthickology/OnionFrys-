
"use client";

import { getExperimentDetails } from "@/lib/ab-testing";

export const CLICK_EVENT_RULES = [];

function getDataLayer() {
  if (typeof window === "undefined") return null;

  window.dataLayer = window.dataLayer || [];
  return window.dataLayer;
}

export function pushDataLayerEvent(eventName, parameters = {}) {
  const dataLayer = getDataLayer();

  if (!dataLayer || !eventName) return;

  dataLayer.push({
    ...parameters,
    event: eventName,
  });
}

let trackingInitialized = false;

export function initializeTracking() {
  if (typeof document === "undefined" || trackingInitialized) return;

  trackingInitialized = true;

  document.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    CLICK_EVENT_RULES.forEach((rule) => {
      const element = target.closest(rule.selector);

      if (!element) return;

      pushDataLayerEvent(rule.eventName, {
        click_text: element.textContent?.trim().slice(0, 100) || "",
        click_url: element.getAttribute("href") || "",
        ...rule.parameters,
      });
    });
  });
}

export function formatEcommerceItem(product, quantity = 1) {
  const assignment = product?.experimentAssignment;

  const item = {
    item_id: String(product.productId || product.id || ""),
    item_name: product.name || product.title || "",
    item_variant: product.variantId || "",
    item_sku: product.sku || "",
    price: Number(product.price || 0),
    quantity: Number(quantity || 1),
  };

  if (assignment) {
    item.experiment_id = assignment.experimentId || "";
    item.experiment_name = assignment.experimentName || "";
    item.experiment_variant =
      assignment.variant?.variant_key || "";
    item.experiment_product_id = assignment.productId || "";
    item.experiment_product_type = assignment.productType || "";
    item.experiment_enrolled = Boolean(assignment.enrolled);
  }

  return item;
}

export function pushEcommerceEvent(
  eventName,
  ecommerce = {},
  eventParameters = {}
) {
  const dataLayer = getDataLayer();

  if (!dataLayer || !eventName) return;

  dataLayer.push({ ecommerce: null });

  dataLayer.push({
    ...eventParameters,
    event: eventName,
    ecommerce,
  });
}

export function trackEcommerce(
  eventName,
  {
    items = [],
    currency = "USD",
    value,
    experimentAssignment = null,
    ...extraParameters
  } = {}
) {
  const formattedItems = Array.isArray(items) ? items : [];

  const calculatedValue = formattedItems.reduce(
    (total, item) =>
      total +
      Number(item.price || 0) *
      Number(item.quantity || 1),
    0
  );

  const experimentParameters = experimentAssignment
    ? {
        experiment_id: experimentAssignment.experimentId,
        experiment_name: experimentAssignment.experimentName,
        experiment_variant:
          experimentAssignment.variant?.variant_key || "",
        experiment_product_id:
          experimentAssignment.productId || "",
        experiment_product_type:
          experimentAssignment.productType || "",
        experiment_enrolled: Boolean(
          experimentAssignment.enrolled
        ),
      }
    : getExperimentDetails();

  pushEcommerceEvent(
    eventName,
    {
      currency,
      value: value ?? calculatedValue,
      items: formattedItems,
    },
    {
      ...extraParameters,
      ...experimentParameters,
    }
  );
}

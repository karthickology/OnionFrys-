
"use client";

const LEGACY_EXPERIMENT_ID = "product_description_test";

function getStorage() {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getValidVariants(experiment) {
  if (!experiment || !Array.isArray(experiment.variants)) {
    return [];
  }

  return experiment.variants
    .filter((variant) => {
      return (
        typeof variant.variant_key === "string" &&
        /^[A-Z]$/.test(variant.variant_key) &&
        Number(variant.traffic_weight) > 0
      );
    })
    .sort((a, b) => {
      return Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0);
    });
}

function getControlVariant(variants) {
  return (
    variants.find((variant) => variant.is_control) ||
    variants[0] ||
    null
  );
}

function chooseWeightedVariant(variants) {
  const totalWeight = variants.reduce(
    (total, variant) => total + Number(variant.traffic_weight || 0),
    0
  );

  if (totalWeight <= 0) return variants[0] || null;

  let randomValue = Math.random() * totalWeight;

  for (const variant of variants) {
    randomValue -= Number(variant.traffic_weight || 0);

    if (randomValue < 0) {
      return variant;
    }
  }

  return variants[variants.length - 1] || null;
}

/**
 * Assigns a visitor to a product experiment.
 *
 * Returns:
 * {
 *   experimentId,
 *   experimentName,
 *   productId,
 *   productType,
 *   variant,
 *   enrolled
 * }
 */
export function getProductExperimentAssignment(experiment) {
  const variants = getValidVariants(experiment);

  if (!experiment?.id || variants.length === 0) {
    return null;
  }

  const controlVariant = getControlVariant(variants);

  if (!controlVariant) return null;

  const storage = getStorage();

  const storageKey = `onionfrys_experiment_${experiment.id}`;

  if (!storage) {
    return {
      experimentId: experiment.id,
      experimentName: experiment.experiment_name || "",
      productId: experiment.product_id,
      productType: experiment.product_type,
      variant: controlVariant,
      enrolled: false,
    };
  }

  try {
    const savedAssignment = storage.getItem(storageKey);

    if (savedAssignment) {
      const parsed = JSON.parse(savedAssignment);

      const savedVariant = variants.find(
        (variant) => variant.variant_key === parsed.variantKey
      );

      if (savedVariant && typeof parsed.enrolled === "boolean") {
        return {
          experimentId: experiment.id,
          experimentName: experiment.experiment_name || "",
          productId: experiment.product_id,
          productType: experiment.product_type,
          variant: savedVariant,
          enrolled: parsed.enrolled,
        };
      }
    }
  } catch {
    // Invalid or unavailable stored assignment: create a new one.
  }

  const trafficPercentage = Math.min(
    100,
    Math.max(0, Number(experiment.traffic_percentage ?? 100))
  );

  const enrolled = Math.random() * 100 < trafficPercentage;

  const selectedVariant = enrolled
    ? chooseWeightedVariant(variants)
    : controlVariant;

  const assignment = {
    experimentId: experiment.id,
    experimentName: experiment.experiment_name || "",
    productId: experiment.product_id,
    productType: experiment.product_type,
    variant: selectedVariant,
    enrolled,
  };

  try {
    storage.setItem(
      storageKey,
      JSON.stringify({
        variantKey: selectedVariant.variant_key,
        enrolled,
      })
    );
  } catch {
    // Continue with the in-memory assignment if storage is unavailable.
  }

  return assignment;
}

/**
 * Creates experiment parameters for ecommerce analytics events.
 */
export function getProductExperimentDetails(assignment) {
  if (!assignment) return {};

  return {
    experiment_id: assignment.experimentId,
    experiment_name: assignment.experimentName,
    experiment_variant: assignment.variant?.variant_key || "",
    experiment_product_id: assignment.productId || "",
    experiment_product_type: assignment.productType || "",
    experiment_enrolled: Boolean(assignment.enrolled),
  };
}

/**
 * Legacy compatibility for existing components.
 * New product experiments should use getProductExperimentAssignment().
 */
export function getExperimentAssignment() {
  const storage = getStorage();

  if (!storage) return "A";

  const storageKey = `onionfrys_experiment_${LEGACY_EXPERIMENT_ID}`;

  try {
    const existing = storage.getItem(storageKey);

    if (existing === "A" || existing === "B") {
      return existing;
    }

    const assignment = Math.random() < 0.5 ? "A" : "B";

    storage.setItem(storageKey, assignment);

    return assignment;
  } catch {
    return "A";
  }
}

/**
 * Legacy compatibility for existing data-layer calls.
 */
export function getExperimentDetails() {
  return {
    experiment_id: LEGACY_EXPERIMENT_ID,
    experiment_variant: getExperimentAssignment(),
  };
}

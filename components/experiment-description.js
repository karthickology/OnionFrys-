
"use client";

import { useEffect, useMemo, useState } from "react";
import { getProductExperimentAssignment } from "@/lib/ab-testing";

const SECTION_HEADINGS = [
  { label: "How it works", pattern: "How it works" },
  { label: "Future direction", pattern: "Where it's going" },
  { label: "Who it's for", pattern: "Who it's for" },
  { label: "Why it matters", pattern: "Why it matters" },
];

function splitIntoParagraphs(value) {
  const text = String(value || "").trim();

  if (!text) return [];

  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length > 1) return lines;

  const sentences = text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .filter(Boolean);

  const paragraphs = [];

  for (let index = 0; index < sentences.length; index += 2) {
    paragraphs.push(sentences.slice(index, index + 2).join(" "));
  }

  return paragraphs.length ? paragraphs : [text];
}

function parseDescription(value) {
  const text = String(value || "")
    .replace(/<[^>]*>/g, "")
    .trim();

  if (!text) {
    return {
      introduction: [],
      sections: [],
    };
  }

  const headingPattern =
    /(How it works\.?|Where it['’]s going\.?|Who it['’]s for\.?|Why it matters\.?)/gi;

  const parts = text.split(headingPattern);

  const introduction = splitIntoParagraphs(parts[0] || "");
  const sections = [];

  for (let index = 1; index < parts.length; index += 2) {
    const headingText = parts[index]
      .replace(/\.$/, "")
      .toLowerCase()
      .replace("’", "'");

    const matchedHeading = SECTION_HEADINGS.find(
      (item) => item.pattern.toLowerCase() === headingText
    );

    const content = parts[index + 1] || "";

    if (matchedHeading && content.trim()) {
      sections.push({
        title: matchedHeading.label,
        paragraphs: splitIntoParagraphs(content),
      });
    }
  }

  if (!sections.length) {
    return {
      introduction: splitIntoParagraphs(text),
      sections: [],
    };
  }

  return {
    introduction,
    sections,
  };
}

export function ExperimentDescription({ product, experiment = null }) {
  const [assignment, setAssignment] = useState(null);

  useEffect(() => {
    if (!experiment) {
      setAssignment(null);
      return;
    }

    setAssignment(getProductExperimentAssignment(experiment));
  }, [experiment]);

  const variantDescription =
    assignment?.variant?.content?.description;

  const descriptionText =
    typeof variantDescription === "string" &&
    variantDescription.trim()
      ? variantDescription
      : product?.description;

  const description = useMemo(
    () => parseDescription(descriptionText),
    [descriptionText]
  );

  if (
    !description.introduction.length &&
    !description.sections.length
  ) {
    return null;
  }

  return (
    <div
      className={`product-description-layout ${
        assignment?.variant?.variant_key
          ? `description-variant-${assignment.variant.variant_key.toLowerCase()}`
          : "description-variant-a"
      }`}
      data-experiment-id={assignment?.experimentId || undefined}
      data-experiment-variant={
        assignment?.variant?.variant_key || undefined
      }
    >
      {description.introduction.length > 0 && (
        <div className="product-description-intro">
          {description.introduction.map((paragraph, index) => (
            <p key={`intro-${index}`}>{paragraph}</p>
          ))}
        </div>
      )}

      {description.sections.length > 0 && (
        <div className="product-description-sections">
          {description.sections.map((section, index) => (
            <section
              className="product-description-section"
              key={`${section.title}-${index}`}
            >
              <h3>{section.title}</h3>

              {section.paragraphs.map((paragraph, paragraphIndex) => (
                <p key={`${section.title}-${paragraphIndex}`}>
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

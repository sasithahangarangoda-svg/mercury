"use client";

import { useEffect, useState } from "react";
import { STATUS, useJoyride } from "react-joyride";

import { PRODUCT_TOUR_STEPS } from "@/lib/tour/steps";
import {
  markTourDone,
  readTourState,
  resetTourState,
  shouldRunTour,
} from "@/lib/tour/storage";

type ProductTourProps = {
  force?: boolean;
  onForceConsumed?: () => void;
};

export function ProductTour({ force = false, onForceConsumed }: ProductTourProps) {
  const [ready, setReady] = useState(false);

  const { Tour, controls, on } = useJoyride({
    steps: PRODUCT_TOUR_STEPS,
    continuous: true,
    scrollToFirstStep: true,
    locale: {
      back: "Back",
      close: "Close",
      last: "Finish",
      next: "Next",
      open: "Open tour",
      skip: "Skip",
    },
    options: {
      zIndex: 10000,
      overlayColor: "rgba(15, 23, 42, 0.45)",
      primaryColor: "var(--primary)",
      textColor: "var(--foreground)",
      backgroundColor: "var(--card)",
      arrowColor: "var(--card)",
      width: 320,
      buttons: ["back", "skip", "primary"],
    },
  });

  useEffect(() => {
    const offEnd = on("tour:end", (data) => {
      if (data.status === STATUS.SKIPPED) {
        markTourDone("skipped");
        return;
      }
      if (data.status === STATUS.FINISHED) {
        markTourDone("completed");
      }
    });

    return () => {
      offEnd();
    };
  }, [on]);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (force) {
      resetTourState();
      const t = window.setTimeout(() => {
        controls.start();
        onForceConsumed?.();
      }, 250);
      return () => window.clearTimeout(t);
    }

    if (shouldRunTour(readTourState())) {
      const t = window.setTimeout(() => {
        controls.start();
      }, 400);
      return () => window.clearTimeout(t);
    }
  }, [ready, force, controls, onForceConsumed]);

  return Tour;
}

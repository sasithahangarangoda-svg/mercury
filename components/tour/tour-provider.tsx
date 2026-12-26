"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ProductTour } from "@/components/tour/product-tour";

type TourContextValue = {
  restartTour: () => void;
};

const TourContext = createContext<TourContextValue | null>(null);

export function TourProvider({ children }: { children: ReactNode }) {
  const [force, setForce] = useState(false);

  const restartTour = useCallback(() => {
    setForce(true);
  }, []);

  const value = useMemo(() => ({ restartTour }), [restartTour]);

  return (
    <TourContext.Provider value={value}>
      {children}
      <ProductTour
        force={force}
        onForceConsumed={() => setForce(false)}
      />
    </TourContext.Provider>
  );
}

export function useProductTour() {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error("useProductTour must be used within TourProvider");
  }
  return ctx;
}
"use client";

import { useEffect } from "react";
import { recordProductView } from "@/lib/client/recentlyViewed";

export function TrackProductView({ productId }: { productId: string }) {
  useEffect(() => {
    recordProductView(productId);
  }, [productId]);

  return null;
}

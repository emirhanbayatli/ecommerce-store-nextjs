"use client";

import { useEffect, useRef } from "react";
import { useCartDispatchContext } from "../CartContextProvider";

export function ClearCartOnSuccess() {
  const cartDispatch = useCartDispatchContext();
  const hasClearedRef = useRef(false);

  useEffect(() => {
    if (!hasClearedRef.current && cartDispatch) {
      hasClearedRef.current = true;
      cartDispatch.clearCart(true);
    }
  }, [cartDispatch]);

  return null;
}

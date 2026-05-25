"use client";

import { useEffect, useMemo, useState } from "react";

export function useColumnCount() {
  const [width, setWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 640,
  );

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return useMemo(() => {
    if (width >= 1280) return 5;
    if (width >= 1024) return 4;
    if (width >= 640) return 3;
    return 2;
  }, [width]);
}

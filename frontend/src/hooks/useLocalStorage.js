import { useEffect, useState } from "react";

// Custom hook : useState synchronisé avec localStorage (useEffect)
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    const fallback = typeof initialValue === "function" ? initialValue() : initialValue;
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* quota dépassé ou stockage indisponible : on ignore */
    }
  }, [key, value]);

  return [value, setValue];
}

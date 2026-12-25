import { useLayoutEffect } from "react";

const saved = new Map<string, number>();

// note: area scroll ada di <main> milik layout yang tidak pernah di-unmount, jadi posisinya terbawa ke halaman berikutnya kalau tidak diatur.
// Layout effect, supaya posisinya sudah benar sebelum view transition mengambil snapshot.
export function useMainScroll(key?: string) {
  useLayoutEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    main.scrollTop = key ? (saved.get(key) ?? 0) : 0;
    if (!key) return;
    const onScroll = () => saved.set(key, main.scrollTop);
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => main.removeEventListener("scroll", onScroll);
  }, [key]);
}

import { useAtom } from "jotai";
import { useMediaQuery } from "@/hooks/use-media-query";
import { homeViewAtom, type HomeView } from "@/store/home-view";

export function useHomeView() {
  const [stored, setView] = useAtom(homeViewAtom);
  const canSplit = useMediaQuery("(min-width: 1024px)");
  const view: HomeView = stored === "split" && !canSplit ? "grid" : stored;
  return { view, setView, canSplit };
}

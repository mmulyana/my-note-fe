import { useAtom } from "jotai";
import { useHomeView } from "@/hooks/use-home-view";
import { ButtonGroup } from "@/components/ui/button-group";
import { homeArrangeAtom } from "@/store/home-view";
import { ViewButtons } from "./view-buttons";

export function HomeViewControls() {
  const { view, setView, canSplit } = useHomeView();
  const [arranging, setArranging] = useAtom(homeArrangeAtom);

  return (
    <ButtonGroup className="glass mr-1 rounded-full">
      <ViewButtons
        view={view}
        onViewChange={setView}
        arranging={arranging}
        onArrangingChange={view === "split" ? undefined : setArranging}
        split={canSplit}
        last
      />
    </ButtonGroup>
  );
}

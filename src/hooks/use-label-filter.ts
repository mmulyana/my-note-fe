import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

const PARAM = "label";

export function useLabelFilter() {
  const [params, setParams] = useSearchParams();
  const labelId = params.get(PARAM) || undefined;

  const setLabelId = useCallback(
    (id: string | undefined) =>
      setParams(
        (prev) => {
          if (id) prev.set(PARAM, id);
          else prev.delete(PARAM);
          return prev;
        },
        { replace: true },
      ),
    [setParams],
  );

  return { labelId, setLabelId };
}

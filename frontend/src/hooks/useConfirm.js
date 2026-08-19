import { useCallback, useState } from "react";

/**
 * Imperative confirm dialog helper.
 * const { confirmState, requestConfirm, resolveConfirm } = useConfirm();
 * const ok = await requestConfirm({ title, description });
 */
export function useConfirm() {
  const [confirmState, setConfirmState] = useState(null); // { title, description, resolve }

  const requestConfirm = useCallback((options) => {
    return new Promise((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const resolveConfirm = useCallback(
    (result) => {
      confirmState?.resolve(result);
      setConfirmState(null);
    },
    [confirmState]
  );

  return { confirmState, requestConfirm, resolveConfirm };
}

import { useCallback, useEffect, useState } from "react";
import { get } from "./api.js";

/* Loads an API path. Replies for a path that is no longer shown are ignored. */
export default function useLoad(path) {
  const [state, setState] = useState({ data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    get(path)
      .then((data) => current && setState({ data, error: null }))
      .catch((error) => current && setState({ data: null, error }));
    return () => { current = false; };
  }, [path, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  // A load that failed for lack of a connection is retried when it returns.
  const unreachable = state.error?.status === 0;
  useEffect(() => {
    if (!unreachable) return undefined;
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, [unreachable, reload]);

  return { ...state, reload };
}

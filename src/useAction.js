import { useState } from "react";

/* Runs one change at a time and keeps its failure for display. Resolves to true on success. */
export default function useAction() {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(work) {
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (failure) {
      setError(failure);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { error, busy, run };
}

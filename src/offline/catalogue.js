import { useCallback, useEffect, useState } from "react";
import { get, isTemporary } from "../api.js";

const { store } = self.EurogripOffline;

async function fetchAllTyres() {
  const tyres = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const result = await get(`/tyres?size=100&sort=model&sort=id&page=${page}`);
    tyres.push(...result.content);
    totalPages = result.totalPages;
    page += 1;
  }
  return tyres;
}

/* The whole catalogue, saved on this device each time it loads, with that copy as the offline fallback. */
export async function loadCatalogue(ownerId) {
  try {
    const tyres = await fetchAllTyres();
    await store.replaceCatalogue(ownerId, tyres).catch(() => { /* offline storage is unavailable */ });
    return { tyres, offline: false };
  } catch (error) {
    if (!isTemporary(error)) throw error;
    const tyres = await store.getCatalogue(ownerId).catch(() => []);
    if (!tyres.length) throw error;
    return { tyres: tyres.sort((a, b) => a.model.localeCompare(b.model)), offline: true };
  }
}

export function matches(tyre, search) {
  const term = search.trim().toLowerCase();
  return !term || [tyre.sku, tyre.model, tyre.tyreSize].some((value) => value?.toLowerCase().includes(term));
}

export function useCatalogue(ownerId) {
  const [state, setState] = useState({ tyres: null, offline: false, error: null });

  const reload = useCallback(() => {
    loadCatalogue(ownerId)
      .then((result) => setState({ ...result, error: null }))
      .catch((error) => setState({ tyres: null, offline: false, error }));
  }, [ownerId]);

  useEffect(() => {
    reload();
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, [reload]);

  return { ...state, reload };
}

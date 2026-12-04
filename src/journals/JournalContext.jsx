import { createContext, useCallback, useEffect, useState } from "react";

import {
  createWorkspace as apiCreate,
  deleteWorkspace as apiDelete,
  disableSyntheticData as apiDisableSynthetic,
  enableSyntheticData as apiEnableSynthetic,
  fetchWorkspaces,
  updateWorkspace as apiUpdate,
} from "@/api/journals.api";
import { useAuth } from "@/auth/useAuth";

import { metadataConflicts, journalPayload } from "./journalConfiguration";

const STORAGE_LAST_KEY = "last_journal_id";
const metaKey = (id) => `journal_meta_${id}`;

function loadMeta(id) {
  try {
    const raw = localStorage.getItem(metaKey(id));
    const value = raw ? JSON.parse(raw) : {};
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function enrichJournal(journal) {
  const local = loadMeta(journal.id);
  let reviewed = null;
  try { reviewed = JSON.parse(localStorage.getItem(`journal_meta_reviewed_${journal.id}`)); } catch { /* Keep the original metadata for review. */ }
  return {
    ...journal,
    journalType: journal.journal_type,
    startingCapital: journal.starting_capital == null ? null : Number(journal.starting_capital),
    breakEvenMethod: journal.break_even_method,
    breakEvenValue: journal.break_even_value == null ? null : Number(journal.break_even_value),
    metadataConflicts: JSON.stringify(reviewed) === JSON.stringify(local) ? [] : metadataConflicts(journal, local),
  };
}

export const JournalContext = createContext(null);

export function JournalProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [journals, setJournals] = useState([]);
  const [activeJournal, setActiveJournal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analyticsVersion, setAnalyticsVersion] = useState(0);

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setJournals([]);
      setActiveJournal(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchWorkspaces();
      const enriched = list.map(enrichJournal);

      setJournals(enriched);

      const lastId = localStorage.getItem(STORAGE_LAST_KEY);
      const last = enriched.find((j) => String(j.id) === lastId);
      const toSelect = last ?? enriched[0] ?? null;
      setActiveJournal(toSelect);
      if (toSelect) localStorage.setItem(STORAGE_LAST_KEY, String(toSelect.id));
    } catch (err) {
      setError(err?.response?.data?.detail ?? err.message ?? "Failed to load journals");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Bootstrap asynchronous journal loading when authentication changes.
    load();
  }, [load]);

  const selectJournal = useCallback((journal) => {
    setActiveJournal(journal);
    localStorage.setItem(STORAGE_LAST_KEY, String(journal.id));
  }, []);

  const createJournal = useCallback(
    async (payload) => {
      const created = await apiCreate(journalPayload(payload));
      const enriched = enrichJournal(created);
      setJournals((prev) => [...prev, enriched]);
      selectJournal(enriched);
      return enriched;
    },
    [selectJournal],
  );

  const renameJournal = useCallback(
    async (id, name) => {
      const updated = await apiUpdate(id, { name });
      const enriched = enrichJournal(updated);
      setJournals((prev) => prev.map((j) => (j.id === id ? enriched : j)));
      if (activeJournal?.id === id) setActiveJournal(enriched);
      return enriched;
    },
    [activeJournal?.id],
  );

  const updateJournal = useCallback(
    async (id, payload) => {
      const updated = await apiUpdate(id, journalPayload(payload));
      const enriched = enrichJournal(updated);
      setJournals((prev) => prev.map((j) => (j.id === id ? enriched : j)));
      if (activeJournal?.id === id) setActiveJournal(enriched);
      if (payload.displayUnit == null) setAnalyticsVersion((v) => v + 1);
      return enriched;
    },
    [activeJournal?.id],
  );

  const setSyntheticData = useCallback(async (id, enabled) => {
    const result = enabled ? await apiEnableSynthetic(id) : await apiDisableSynthetic(id);

    const patch = { synthetic_data_enabled: !!result.enabled };
    setJournals((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
    setActiveJournal((prev) => (prev?.id === id ? { ...prev, ...patch } : prev));
    setAnalyticsVersion((v) => v + 1);
    return result;
  }, []);

  const deleteJournal = useCallback(
    async (id) => {
      await apiDelete(id);
      try {
        localStorage.removeItem(metaKey(id));
      } catch {
        /* Storage may be unavailable in private browsing. */
      }
      const remaining = journals.filter((j) => j.id !== id);
      setJournals(remaining);
      if (activeJournal?.id === id) {
        const next = remaining[0] ?? null;
        setActiveJournal(next);
        if (next) localStorage.setItem(STORAGE_LAST_KEY, String(next.id));
        else localStorage.removeItem(STORAGE_LAST_KEY);
      }
    },
    [activeJournal?.id, journals],
  );

  const resolveMetadata = useCallback(async (id, useLocal) => {
    const local = loadMeta(id);
    if (useLocal) await apiUpdate(id, journalPayload(local));
    // Retain the original local-only configuration as a recovery copy.
    // A changed local snapshot triggers review again; failed writes never acknowledge it.
    localStorage.setItem(`journal_meta_reviewed_${id}`, JSON.stringify(local));
    await load();
  }, [load]);

  const refreshAnalytics = useCallback(() => setAnalyticsVersion(version => version + 1), []);

  const value = {
    // Primary journal API
    journals,
    resolveMetadata,
    activeJournal,
    selectJournal,
    createJournal,
    renameJournal,
    updateJournal,
    deleteJournal,
    setSyntheticData,
    refetchJournals: load,
    loading,
    error,
    analyticsVersion,
    refreshAnalytics,
    // Backward-compat aliases so existing hooks (useTrades, useHubAnalytics, etc.)
    // continue to work without modification
    workspaces: journals,
    activeWorkspace: activeJournal,
    selectWorkspace: selectJournal,
    createWorkspace: createJournal,
    renameWorkspace: renameJournal,
    deleteWorkspace: deleteJournal,
    refetchWorkspaces: load,
  };

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

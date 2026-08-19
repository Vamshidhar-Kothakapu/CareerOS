import { useCallback, useEffect, useState } from "react";
import { applications as appsApi, ApiError } from "../api";

/** Loads an application list + stats for a given status filter, and exposes CRUD helpers. */
export function useApplications(statusFilter) {
  const [list, setList] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [listData, statsData] = await Promise.all([
        appsApi.list(statusFilter || undefined),
        appsApi.stats(),
      ]);
      setList(listData);
      setStats(statsData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't load your applications. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(async (payload) => {
    await appsApi.create(payload);
    await load();
  }, [load]);

  const update = useCallback(async (id, payload) => {
    await appsApi.update(id, payload);
    await load();
  }, [load]);

  const remove = useCallback(async (id) => {
    await appsApi.remove(id);
    await load();
  }, [load]);

  return { list, stats, loading, error, reload: load, create, update, remove };
}

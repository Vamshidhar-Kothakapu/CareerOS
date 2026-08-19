import { useCallback, useEffect, useState } from "react";
import { resumes as resumesApi, ApiError } from "../api";

/** Loads the current user's uploaded resumes and exposes upload/download/delete helpers. */
export function useResumes() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await resumesApi.list();
      setList(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't load your resumes. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const upload = useCallback(async (file) => {
    await resumesApi.upload(file);
    await load();
  }, [load]);

  const download = useCallback(async (id, filename) => {
    await resumesApi.download(id, filename);
  }, []);

  const view = useCallback(async (id) => {
    await resumesApi.view(id);
  }, []);

  const remove = useCallback(async (id) => {
    await resumesApi.remove(id);
    await load();
  }, [load]);

  return { list, loading, error, reload: load, upload, download, view, remove };
}

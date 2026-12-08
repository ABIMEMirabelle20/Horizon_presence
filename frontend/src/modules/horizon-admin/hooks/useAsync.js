import { useEffect, useRef, useState } from 'react';

/**
 * Charge des données via une fonction asynchrone et expose { data, loading, error, reload, retry }.
 *  - le chargement est DÉRIVÉ de la clé des dépendances (aucun setState synchrone dans un effet) ;
 *  - reload() relance le chargement sans afficher l'état « chargement » (rafraîchissement discret) ;
 *  - retry() relance le chargement en affichant l'état « chargement ».
 */
export function useAsync(fn, deps = []) {
  const depsKey = JSON.stringify(deps);
  const [loadVersion, setLoadVersion] = useState(0);
  const [silentVersion, setSilentVersion] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const fnRef = useRef(fn);
  const currentKey = `${depsKey}|${loadVersion}`;

  useEffect(() => { fnRef.current = fn; });

  useEffect(() => {
    let alive = true;
    fnRef.current()
      .then((data) => { if (alive) setResult({ key: currentKey, data, error: null }); })
      .catch((error) => { if (alive) setResult({ key: currentKey, data: null, error }); });
    return () => { alive = false; };
  }, [currentKey, silentVersion]);

  const loading = result.key !== currentKey;
  return {
    data: result.data,
    loading,
    error: loading ? null : result.error,
    reload: () => setSilentVersion((v) => v + 1),
    retry: () => setLoadVersion((v) => v + 1),
  };
}

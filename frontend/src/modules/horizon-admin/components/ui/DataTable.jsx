import { useMemo, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState, TableSkeleton } from './States';

/**
 * Tableau de données : tri, pagination et affichage en cartes sur mobile.
 * columns: [{ key, label, render?(row), sortValue?(row), sortable?, className?, align? , actions? }]
 */
export function DataTable({ columns, rows, rowKey = 'id', pageSize = 8, onRowClick, loading, empty, caption }) {
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);
  const [rowCount, setRowCount] = useState(rows.length);
  if (rowCount !== rows.length) { setRowCount(rows.length); setPage(1); }

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    const val = (r) => (col.sortValue ? col.sortValue(r) : r[col.key]);
    return [...rows].sort((a, b) => {
      const x = val(a); const y = val(b);
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'fr', { sensitivity: 'base' });
      return sort.dir === 'asc' ? r : -r;
    });
  }, [rows, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages);
  const slice = sorted.slice((current - 1) * pageSize, current * pageSize);

  const toggleSort = (key) => setSort((s) => (!s || s.key !== key ? { key, dir: 'asc' } : s.dir === 'asc' ? { key, dir: 'desc' } : null));

  if (loading) return <TableSkeleton />;
  if (!rows.length) return empty || <EmptyState title="Aucun résultat" text="Modifier les filtres ou la recherche pour afficher des éléments." />;

  const visiblePages = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - current) <= 1);

  return (
    <div>
      <div className="table-wrap">
        <table className="table table--responsive">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th key={c.key} scope="col" className={`${c.sortable ? 'is-sortable' : ''} ${c.actions ? 'col-actions' : ''}`} style={{ textAlign: c.align }}
                    onClick={c.sortable ? () => toggleSort(c.key) : undefined} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    <span className="th-inner">{c.label}
                      {c.sortable && (active ? (sort.dir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} opacity={0.45} />)}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {slice.map((row, i) => (
              <Motion.tr key={row[rowKey]} className={onRowClick ? 'is-clickable' : ''} onClick={onRowClick ? () => onRowClick(row) : undefined}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: Math.min(i * 0.025, 0.2) }}>
                {columns.map((c, ci) => (
                  <td key={c.key} data-label={c.label} className={`${ci === 0 ? 'cell-first' : ''} ${c.actions ? 'col-actions' : ''} ${c.className || ''}`} style={{ textAlign: c.align }}
                    onClick={c.actions ? (e) => e.stopPropagation() : undefined}>
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </Motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > pageSize && (
        <nav className="pagination" aria-label="Pagination">
          <span className="text-sm text-muted">{(current - 1) * pageSize + 1} à {Math.min(current * pageSize, sorted.length)} sur {sorted.length}</span>
          <div className="pagination__pages">
            <button className="page-btn" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Page précédente"><ChevronLeft size={16} /></button>
            {visiblePages.map((p, i) => (
              <span key={p} style={{ display: 'contents' }}>
                {i > 0 && p - visiblePages[i - 1] > 1 && <span className="page-btn" style={{ background: 'transparent' }}>...</span>}
                <button className={`page-btn ${p === current ? 'is-active' : ''}`} onClick={() => setPage(p)} aria-current={p === current ? 'page' : undefined}>{p}</button>
              </span>
            ))}
            <button className="page-btn" disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Page suivante"><ChevronRight size={16} /></button>
          </div>
        </nav>
      )}
    </div>
  );
}

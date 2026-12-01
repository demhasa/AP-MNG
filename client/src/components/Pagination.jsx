export default function Pagination({ page, total, pageSize, onChange }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const pages = [];
  for (let i = 1; i <= pageCount; i++) pages.push(i);

  return (
    <div className="pagination">
      <span className="pagination-info">
        Duke shfaqur {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)} nga {total} regjistrime
      </span>
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>&laquo; Para</button>
      {pages.map((p) => (
        <button type="button" key={p} className={p === page ? 'active' : ''} onClick={() => onChange(p)}>{p}</button>
      ))}
      <button type="button" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>Pas &raquo;</button>
    </div>
  );
}

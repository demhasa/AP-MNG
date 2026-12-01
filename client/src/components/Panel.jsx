export default function Panel({ title, actions, children, className = '' }) {
  return (
    <div className={'panel ' + className}>
      {title && (
        <div className="panel-heading">
          <span>{title}</span>
          {actions && <div className="panel-actions">{actions}</div>}
        </div>
      )}
      <div className="panel-body">{children}</div>
    </div>
  );
}

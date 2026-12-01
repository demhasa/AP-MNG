export default function Message({ type = 'error', text }) {
  if (!text) return null;
  const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle';
  return (
    <div className={'message message-' + type}>
      <i className={'fa ' + icon}></i> {text}
    </div>
  );
}

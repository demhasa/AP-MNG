import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="login-page">
      <div className="login-box">
        <div className="panel-heading">Faqja nuk u gjet</div>
        <div className="panel-body">
          <p>Faqja që po kërkoni nuk ekziston ose është zhvendosur.</p>
          <Link to="/" className="btn btn-default">Kthehu në faqen kryesore</Link>
        </div>
      </div>
    </div>
  );
}

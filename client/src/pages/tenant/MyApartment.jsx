import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import Panel from '../../components/Panel.jsx';
import PhotoGallery from '../../components/PhotoGallery.jsx';
import { formatMoney } from '../../format.js';

export default function MyApartment() {
  const { data, error, loading } = useLoad('/portal/apartment');

  if (loading) return <Loading />;
  if (error) return <Message text={error} />;
  if (!data.apartment) {
    return (
      <>
        <h1 className="page-title">Banesa ime</h1>
        <Panel title="Banesa ime"><p className="muted">Aktualisht nuk keni një banesë të caktuar.</p></Panel>
      </>
    );
  }

  const { apartment, contract } = data;

  return (
    <>
      <h1 className="page-title">Banesa ime: {apartment.name}</h1>
      <div className="two-columns">
        <Panel title="Fotografitë">
          <PhotoGallery images={apartment.images} />
        </Panel>
        <Panel title="Informacioni i banesës">
          <table className="details-table">
            <tbody>
              <tr><th>Adresa</th><td>{apartment.address}</td></tr>
              <tr><th>Qyteti</th><td>{apartment.city}</td></tr>
              <tr><th>Dhoma</th><td>{apartment.rooms}</td></tr>
              <tr><th>Banjo</th><td>{apartment.bathrooms}</td></tr>
              <tr><th>Sipërfaqja</th><td>{Number(apartment.area)} m²</td></tr>
              <tr><th>Qiraja mujore</th><td><strong>{formatMoney(contract.monthlyRent)}</strong></td></tr>
            </tbody>
          </table>
          <p className="description">{apartment.description}</p>
        </Panel>
      </div>
    </>
  );
}

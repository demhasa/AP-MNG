import { Link, useParams } from 'react-router-dom';
import useLoad from '../../components/useLoad.js';
import Loading from '../../components/Loading.jsx';
import Message from '../../components/Message.jsx';
import { formatDate, formatMoney, todayInput } from '../../format.js';

export default function ContractPrint() {
  const { id } = useParams();
  const { data, error, loading } = useLoad('/contracts/' + id);

  if (loading) return <Loading />;
  if (error) return <Message text={error} />;

  const { contract } = data;
  const { tenant, apartment } = contract;

  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}><i className="fa fa-print"></i> Printo / Ruaj si PDF</button>
        <Link to={`/admin/contracts/${id}`} className="btn btn-default">Kthehu</Link>
      </div>

      <div className="print-document">
        <h1>KONTRATË PËR DHËNIEN E BANESËS ME QIRA</h1>
        <p className="center">Nr. {contract.contractNumber}</p>

        <h2>Neni 1 - Palët kontraktuese</h2>
        <p><strong>Qiradhënësi:</strong> Pronari / Administratori i banesave.</p>
        <p>
          <strong>Qiramarrësi:</strong> {tenant.firstName} {tenant.lastName}, me adresë {tenant.personalAddress || '-'},
          tel. {tenant.phone}, email {tenant.user.email}.
        </p>

        <h2>Neni 2 - Objekti i kontratës</h2>
        <p>
          Qiradhënësi i jep me qira qiramarrësit banesën "{apartment.name}", në adresën {apartment.address}, {apartment.city},
          me sipërfaqe {Number(apartment.area)} m², {apartment.rooms} dhoma dhe {apartment.bathrooms} banjo.
        </p>

        <h2>Neni 3 - Kohëzgjatja</h2>
        <p>Kontrata vlen nga data {formatDate(contract.startDate)} deri më {formatDate(contract.endDate)}.</p>

        <h2>Neni 4 - Qiraja dhe pagesa</h2>
        <p>
          Qiraja mujore është {formatMoney(contract.monthlyRent)}. Qiraja paguhet deri më datën {contract.paymentDueDay} të
          çdo muaji. Qiramarrësi ka paguar depozitë në vlerë prej {formatMoney(contract.deposit)}, e cila i kthehet në
          përfundim të kontratës nëse banesa dorëzohet në gjendje të rregullt.
        </p>

        <h2>Neni 5 - Detyrimet e qiramarrësit</h2>
        <p>
          Qiramarrësi detyrohet ta përdorë banesën me kujdes, të paguajë shpenzimet e rrymës, ujit dhe ngrohjes, dhe të
          njoftojë qiradhënësin për çdo dëmtim përmes sistemit të kërkesave për mirëmbajtje.
        </p>

        {contract.notes && (
          <>
            <h2>Neni 6 - Dispozita të veçanta</h2>
            <p>{contract.notes}</p>
          </>
        )}

        <div className="signatures">
          <div>Qiradhënësi<br /><br />_______________________</div>
          <div>Qiramarrësi<br /><br />_______________________</div>
        </div>
        <p className="print-date">Data e printimit: {formatDate(todayInput())}</p>
      </div>
    </div>
  );
}

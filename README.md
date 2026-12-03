# Sistemi i Menaxhimit të Banesave dhe Qirave

## Përshkrimi i projektit

Aplikacion web për menaxhimin e banesave me qira, të qiramarrësve, të kontratave, të pagesave mujore të qirasë dhe të kërkesave për mirëmbajtje. Projekti është zhvilluar si projekt universitar në lëndën e inxhinierisë softuerike.

## Qëllimi i aplikacionit

Pronari i disa banesave shpesh i mban të dhënat në fletore ose në tabela Excel. Ky aplikacion i bashkon të gjitha në një vend:

- cilat banesa janë të lira ose të zëna,
- kush jeton në secilën banesë dhe me çfarë kontrate,
- kush e ka paguar qiranë e muajit dhe kush është me vonesë,
- cilat probleme teknike janë raportuar dhe në çfarë faze janë.

Qiramarrësi ka llogarinë e vet ku sheh banesën, kontratën, pagesat dhe mund të raportojë probleme.

## Teknologjitë e përdorura

| Pjesa | Teknologjia |
|---|---|
| Frontend | React 19, React Router, Vite |
| Stilizimi | CSS i thjeshtë, Font Awesome për ikona |
| Grafikët | Chart.js |
| Backend | Node.js, Express 5 |
| Databaza | PostgreSQL |
| ORM | Prisma |
| Autentikimi | Sesione (express-session + connect-pg-simple), fjalëkalime me bcrypt |
| Ngarkimi i fotove | Multer |
| Testet | Test runner i Node.js (`node --test`) |

## Funksionalitetet kryesore

- **Banesat**: shtimi, ndryshimi, fshirja (vetëm nëse nuk ka kontrata), fotografi, kërkimi, filtrimi sipas statusit dhe qytetit, renditja sipas çmimit.
- **Qiramarrësit**: regjistrimi me llogari, ndryshimi i të dhënave, caktimi në banesë, historiku i pagesave, çaktivizimi i llogarisë.
- **Kontratat**: krijimi, ndryshimi i kushteve, përfundimi dhe anulimi, kontratat që skadojnë brenda 30 ditëve, faqja për printim ose ruajtje si PDF.
- **Pagesat**: detyrimet mujore gjenerohen nga kontratat aktive, pagesat regjistrohen manualisht (edhe pjesërisht), statusi llogaritet automatikisht, filtrat sipas muajit, vitit, statusit, qiramarrësit dhe banesës.
- **Mirëmbajtja**: qiramarrësi dërgon kërkesë me foto opsionale, administratori ndryshon statusin dhe prioritetin dhe shkruan përgjigje, historiku ruhet.
- **Paneli kryesor**: statistikat, grafiku i të ardhurave, pagesat e fundit, pagesat e vonuara, kërkesat e fundit dhe kontratat që skadojnë.
- **Raportet**: të ardhurat mujore dhe vjetore, borxhet, pagesat sipas qiramarrësit, zënia e banesave, statistikat e mirëmbajtjes, eksporti CSV.

## Rolet e përdoruesve

**Administratori (pronari)** ka qasje të plotë në të gjitha modulet.

**Qiramarrësi** sheh vetëm:

- banesën e tij dhe fotografitë,
- kontratën dhe qiranë mujore,
- historikun e pagesave, afatin e radhës dhe borxhin,
- kërkesat e veta për mirëmbajtje,
- profilin (mund të ndryshojë telefonin, adresën dhe fjalëkalimin).

Çdo kërkesë në server kontrollon sesionin dhe rolin. Te rrugët e qiramarrësit (`/api/portal/...`) id-ja e qiramarrësit merret gjithmonë nga sesioni, jo nga kërkesa, prandaj një qiramarrës nuk mund t'i shohë të dhënat e tjetrit.

## Struktura e databazës

| Tabela | Përmbajtja |
|---|---|
| `users` | Llogaritë: email, fjalëkalimi i hash-uar, roli (ADMIN/TENANT), aktiv/joaktiv |
| `tenants` | Të dhënat personale të qiramarrësit (lidhet 1:1 me `users`) |
| `apartments` | Banesat: adresa, qyteti, dhomat, sipërfaqja, qiraja, statusi |
| `apartment_images` | Fotografitë e banesave |
| `contracts` | Kontratat: qiramarrësi, banesa, datat, qiraja, depozita, dita e pagesës, statusi |
| `rent_obligations` | Detyrimi i qirasë për çdo muaj të një kontrate |
| `payments` | Pagesat reale (një detyrim mund të ketë disa pagesa) |
| `maintenance_requests` | Kërkesat për mirëmbajtje |
| `maintenance_updates` | Historiku i ndryshimeve dhe përgjigjet e administratorit |
| `session` | Sesionet e përdoruesve të kyçur |

Disa rregulla të rëndësishme:

- **Detyrim dhe pagesë janë gjëra të ndryshme.** Detyrimi thotë "për muajin mars duhen paguar 400 €". Pagesa thotë "më 3 mars u pranuan 200 €". Shuma e paguar dhe borxhi llogariten nga pagesat.
- **Një detyrim për muaj për kontratë.** Indeksi unik `(contract_id, year, month)` e garanton këtë në nivel databaze. Gjenerimi përdor `skipDuplicates`, prandaj mund të ekzekutohet sa herë të duhet pa krijuar dyfishime.
- **Statusi i pagesës** llogaritet kështu: e paguar plotësisht → *E paguar*; ka mbetje dhe afati ka kaluar → *E vonuar*; është paguar një pjesë → *E paguar pjesërisht*; përndryshe → *Në pritje*.
- **Historiku financiar ruhet.** Kontratat dhe pagesat nuk fshihen. Çelësat e jashtëm përdorin `RESTRICT`, kështu që nuk mund të fshihet një qiramarrës ose banesë që ka kontrata.
- **Transaksione.** Krijimi i kontratës (kontrata + statusi i banesës + detyrimet), regjistrimi i pagesës dhe përditësimi i kërkesës për mirëmbajtje bëhen brenda transaksioneve. Rreshti i banesës bllokohet me `SELECT ... FOR UPDATE` që dy kontrata të mos krijohen njëkohësisht për të njëjtën banesë.

Skema e plotë gjendet te [server/prisma/schema.prisma](server/prisma/schema.prisma).

## Instalimi i projektit

Kërkesat: **Node.js 20+** dhe **PostgreSQL 14+**.

```bash
git clone <adresa-e-repository-t>
cd <dosja-e-projektit>
npm install
```

## Konfigurimi i databazës

1. Krijoni dy databaza në PostgreSQL, një për punë dhe një për testet:

   ```sql
   CREATE DATABASE rental_db;
   CREATE DATABASE rental_test;
   ```

2. Kopjoni skedarin e shembullit dhe plotësoni të dhënat e lidhjes:

   ```bash
   cp server/.env.example server/.env
   ```

   Në `server/.env` ndryshoni `DATABASE_URL`, `TEST_DATABASE_URL` dhe vendosni një `SESSION_SECRET` të gjatë (së paku 32 karaktere).

3. Krijoni tabelat dhe mbushni databazën me të dhëna demonstruese:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

## Mënyra e nisjes lokale

Hapni dy terminale:

```bash
npm run dev:server    # API në http://localhost:3001
npm run dev:client    # aplikacioni në http://localhost:5173
```

Pastaj hapni **http://localhost:5173** në shfletues.

Për versionin e ndërtuar (një server i vetëm):

```bash
npm run build
npm start             # http://localhost:3001
```

Komanda të tjera:

```bash
npm test              # testet (testet e integrimit kërkojnë TEST_DATABASE_URL)
npm run lint          # kontrolli i kodit me ESLint
```

> Kujdes: testet e integrimit e fshijnë dhe e mbushin përsëri databazën `TEST_DATABASE_URL`. Mos e vendosni atë të njëjtë me databazën e punës.

## Llogaritë demonstruese

| Roli | Email | Fjalëkalimi |
|---|---|---|
| Administrator | admin@example.com | Admin123! |
| Qiramarrës | tenant@example.com | Tenant123! |
| Qiramarrësit e tjerë demo | p.sh. blerim.gashi@example.com | Qiramarres123! |

**Këto llogari janë vetëm për zhvillim dhe demonstrim. Para përdorimit real duhet të ndryshohen fjalëkalimet (ose të fshihen llogaritë demo) dhe të vendoset një `SESSION_SECRET` i ri.**

Të dhënat demo krijohen në lidhje me datën e sotme, prandaj gjithmonë ka pagesa të kryera, pagesa në pritje, disa pagesa të vonuara dhe kontrata që skadojnë së shpejti.

## Fotografitë

Fotografitë e banesave demo janë marrë nga [Unsplash](https://unsplash.com) dhe përdoren sipas licencës së Unsplash.

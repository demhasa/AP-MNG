# Prezantimi i Projektit AP-MNG

## 1. Titulli i Projektit

**AP-MNG — Sistem për Menaxhimin e Banesave dhe Qirave**

- **Studenti/ja:** [Emri dhe mbiemri i studentit]
- **Autori i këtij prezantimi:** [Emri dhe mbiemri i studentit]
- **Përshkrimi:** Aplikacion web për organizimin e banesave me qira, qiramarrësve, kontratave, pagesave dhe kërkesave për mirëmbajtje.

Ky projekt paraqet një përshtatje të vogël të projektit ekzistues [AP-MNG](https://github.com/demhasa/AP-MNG). Kodi, funksionalitetet dhe kontributi i autorit origjinal ruhen dhe njihen si bazë e kësaj pune.

## 2. Hyrje

Menaxhimi i disa banesave me qira përfshin shumë të dhëna që duhen mbajtur të përditësuara: gjendjen e banesave, informacionin për qiramarrësit, afatet e kontratave, pagesat dhe problemet që kërkojnë mirëmbajtje. Kur këto të dhëna ruhen në dokumente të ndara ose shënime, bëhet më e vështirë të ndiqet gjendja e tyre.

AP-MNG i mbledh këto procese në një aplikacion të vetëm. Administratori menaxhon pronat dhe të dhënat përkatëse, ndërsa qiramarrësi mund të shohë informacionin e vet dhe të raportojë nevoja për mirëmbajtje.

## 3. Qëllimi i Projektit

Qëllimi i projektit është të lehtësojë organizimin e qiradhënies dhe të sigurojë qasje të qartë në informacionin e rëndësishëm. Aplikacioni synon:

- të mbajë të organizuara të dhënat dhe gjendjen e banesave;
- të lidhë qiramarrësit me banesat dhe kontratat përkatëse;
- të ndihmojë në përcjelljen e detyrimeve dhe pagesave mujore;
- të mundësojë raportimin dhe përcjelljen e kërkesave për mirëmbajtje;
- t'u ofrojë administratorit dhe qiramarrësit pamje të përshtatshme për rolin e tyre.

## 4. Teknologjitë e Përdorura

- **JavaScript dhe Node.js** — përdoren për kodin e aplikacionit dhe ekzekutimin e serverit.
- **React 19** — ndërton ndërfaqen dhe faqet e aplikacionit.
- **React Router** — organizon kalimin ndërmjet faqeve sipas rolit të përdoruesit.
- **Vite** — shërben për nisjen dhe ndërtimin e pjesës së ndërfaqes.
- **CSS** — përcakton pamjen, ngjyrat dhe përshtatjen e ndërfaqes.
- **Font Awesome** — ofron ikonat e përdorura në ndërfaqe.
- **Chart.js** — paraqet të dhënat statistikore në grafikë.
- **Express 5** — ndërton serverin dhe rrugët e API-së që përdor aplikacioni.
- **PostgreSQL** — ruan të dhënat e banesave, përdoruesve, kontratave, pagesave dhe mirëmbajtjes.
- **Prisma** — lidh aplikacionin me databazën dhe organizon qasjen te të dhënat.
- **Sesione dhe bcryptjs** — mbështesin hyrjen e përdoruesve dhe ruajtjen e sigurt të fjalëkalimeve.
- **Multer** — përdoret për pranimin e fotografive të banesave dhe kërkesave për mirëmbajtje.
- **Testuesi i integruar i Node.js** — ekzekuton testet e projektit.

## 5. Funksionalitetet Kryesore

- **Menaxhimi i banesave:** administratori mund të shtojë dhe përditësojë banesa, të menaxhojë fotografitë, t'i kërkojë e filtrojë ato dhe t'i fshijë kur nuk kanë kontrata të lidhura.
- **Menaxhimi i qiramarrësve:** krijimi dhe përditësimi i llogarive, caktimi i qiramarrësve në banesa dhe shikimi i të dhënave e pagesave të tyre.
- **Kontratat:** krijimi, përditësimi, përfundimi ose anulimi i kontratave; aplikacioni paraqet edhe kontratat që po i afrohen skadimit dhe ofron faqe të përshtatshme për printim.
- **Pagesat:** krijimi i detyrimeve mujore, regjistrimi i pagesave të plota ose të pjesshme dhe përcjellja e pagesave në pritje apo të vonuara.
- **Mirëmbajtja:** qiramarrësi mund të dërgojë kërkesë, me fotografi sipas nevojës; administratori mund të përditësojë statusin dhe përparësinë, ndërsa historiku i ndryshimeve ruhet.
- **Paneli dhe raportet:** paraqitja e statistikave, të ardhurave, pagesave, kërkesave dhe kontratave që po skadojnë, si dhe krijimi i raporteve financiare e të mirëmbajtjes me mundësi eksporti CSV.
- **Qasje sipas roleve:** administratori ka qasje në modulet e menaxhimit, kurse qiramarrësi sheh banesën, kontratën, pagesat, kërkesat dhe profilin e vet.

## 6. Struktura e Aplikacionit

Projekti është i ndarë në pjesën e ndërfaqes dhe pjesën e serverit:

- **`client/`** përmban aplikacionin React. Te `src/pages/admin/` dhe `src/pages/tenant/` gjenden faqet përkatëse për administratorin dhe qiramarrësin. Komponentët e përbashkët ruhen te `src/components/`, ndërsa stilet gjenden te `src/styles/`.
- **`server/`** përmban aplikacionin Express, rrugët e API-së, verifikimin e qasjes, funksionet ndihmëse dhe testet. Te `server/prisma/` gjenden skema dhe të dhënat fillestare për databazën.
- **`api/`** përmban hyrjen e përdorur për vendosjen e aplikacionit në Vercel.
- Skedarët `package.json` në rrënjë dhe në pjesët përkatëse organizojnë varësitë dhe komandat e projektit.

## 7. Pamja dhe Ndërfaqja

Ndërfaqja përdor një organizim të përbashkët me navigim anësor dhe zonë kryesore për përmbajtjen. Informacioni paraqitet përmes tabelave, formularëve, paneleve dhe grafikëve. Faqet dhe opsionet e dukshme ndryshojnë sipas rolit, në mënyrë që administratori dhe qiramarrësi të kenë qasje te funksionet përkatëse.

Për këtë përshtatje janë bërë vetëm ndryshime të lehta në identitetin vizual: sfondi është bërë pak më i çelët dhe ngjyra kryesore blu është zhvendosur në një nuancë pak më të butë. Struktura dhe mënyra e përdorimit të aplikacionit janë ruajtur.

## 8. Përfundimi

AP-MNG synon ta bëjë më të lehtë menaxhimin e banesave me qira duke i mbajtur në një vend të dhënat e pronave, qiramarrësve, kontratave, pagesave dhe mirëmbajtjes. Projekti ofron funksione të ndara sipas roleve dhe mjete për përcjelljen e proceseve kryesore. Në këtë përshtatje janë ruajtur aplikacioni dhe funksionalitetet e tij, ndërsa është shtuar ky prezantim në shqip dhe janë bërë ndryshime të vogla vizuale.

**Falënderim:** Projekti origjinal AP-MNG dhe autori i tij, Agim Demhasaj, njihen si themeli i kësaj përshtatjeje.

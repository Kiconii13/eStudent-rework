# eStudent — lokalni frontend snapshot-i za dizajn iteraciju

Statične, lokalno uredljive kopije **7 najvažnijih stranica** eStudent portala
(`https://student.etf.bg.ac.rs`), preuzete **20. 12. 2026.** radi lokalnog UI/UX redizajna.

> **Napomena o korišćenju:** ovo je interni prototip za dizajn iteraciju. Originalni CSS, JS,
> logo i ostali asseti su vlasništvo Elektrotehničkog fakulteta / eStudent platforme — ne
> distribuirati javno. Snapshot-i sadrže podatke prijavljenog test naloga (npr. spisak ispita,
> ocene, datume polaganja). Pre deljenja, objavljivanja ili commita u javni repo obavezno
> anonimizovati / zameniti mock podacima.

---

## 1. Sadržaj foldera

```
estudent-frontend/
├── index.html                 # galerija / preview alat (širina + tema + izbor stranice)
├── README.md                  # ovo uputstvo
├── pages/
│   ├── auth.html              # /ui/auth/                    (Prijava)
│   ├── dashboard.html         # /ui/student/                (Početna)
│   ├── ispiti.html            # /ui/student/ispiti          (Ispiti)
│   ├── rezultati-ispita.html  # /ui/student/rezultati-ispita
│   ├── ispitni-rokovi.html    # /ui/student/ispitni-rokovi
│   ├── biranje-predmeta.html  # /ui/student/biranje-predmeta
│   └── raspored-casova.html   # /ui/student/raspored-casova
└── assets/
    ├── css/                   # originalni CSS fajlovi (global + po stranici + instance/theme.css)
    ├── img/                   # logo i favicon (logo / logo-dark / logo-mobile / logo-mobile-dark / favicon)
    ├── fonts/                 # self-hosted IBM Plex Sans (WOFF2, latin/latin-ext/ćirilica)
    ├── original-js/           # originalni JS chunk-ovi (samo za referencu — ne izvršavaju se)
    ├── local/
    │   ├── snapshot.js        # lokalna tema, logo swap, navigacija + lokalne interakcije prototipa
    │   └── overrides.css      # primenjeni UX/UI redizajn (tokeni, komponente, stranice)
    └── manifest.json          # mapa originalnih URL-ova → lokalnih fajlova + spisak stranica
```

### Preuzete stranice

| Stranica | Lokalni fajl | Originalna ruta | Napomena |
|---|---|---|---|
| Prijava | `pages/auth.html` | `/ui/auth/` | Javna login stranica; uključuje logo, formu i pomoć pri prijavi. |
| Početna | `pages/dashboard.html` | `/ui/student/` | Hero, 5 primarnih kartica (Распоред часова, Предмети, Испити, Уплате, Обавештења); preostalih 19 servisa u grupisanom levom navbaru (desktop) i „Више“ sheet-u (mobile/tablet). |
| Ispiti | `pages/ispiti.html` | `/ui/student/ispiti` | Tabela dostupnih i prijavljenih ispita; na mobilnom CSS prikazuje kartice. |
| Rezultati ispita | `pages/rezultati-ispita.html` | `/ui/student/rezultati-ispita` | Položeni i nepoloženi ispiti; najveći DOM (≈212 KB). |
| Ispitni rokovi | `pages/ispitni-rokovi.html` | `/ui/student/ispitni-rokovi` | Tabela rokova i filteri „моји / сви“. |
| Predmeti | `pages/biranje-predmeta.html` | `/ui/student/biranje-predmeta` | Tabela predmeta, tabovi, dugme „Бирај предмете“. |
| Raspored časova | `pages/raspored-casova.html` | `/ui/student/raspored-casova` | Filteri, tabovi, raspored po danima. |

---

## 2. Pokretanje lokalno

Najjednostavnije (preporučeno):

```powershell
cd C:\Users\Korisnik\Desktop\eStudent\estudent-frontend
python -m http.server 5500
```

Zatim otvori: <http://localhost:5500/> (ili otvori `index.html` direktno u browseru —
sve putanje su relativne, pa radi i preko `file://`).

`index.html` omogućava:

- izbor stranice (leva lista / horizontalni chip-ovi na malim ekranima),
- izbor širine viewporta: **Desktop 1280**, **Tablet 768**, **Mobilni 390**,
- izbor teme: **Auto** (prati OS), **Svetla**, **Tamna**,
- dugme **Otvori u novom tabu** i link ka originalnoj stranici na eStudentu.

Tema se na pojedinačnoj snapshot stranici može forsirati i query parametrom:

```
pages/dashboard.html?theme=light
pages/dashboard.html?theme=dark
pages/dashboard.html?theme=auto
```

`assets/local/snapshot.js` postavlja `data-theme` na `<html>` i upravlja lokalnim
interakcijama prototipa: tema (svetla/tamna/auto), logo varijante u zaglavlju,
grupisani servisi u levom navbaru (desktop) i „Више“ bottom sheet na mobilnom/tabletu
(uključujući Escape, backdrop i focus trap), otvaranje/zatvaranje menija naloga,
prikaz/skrivanje lozinke, zatvorenu pomoć pri prijavi na mobilnom, kao i vizuelno
prebacivanje tabova, chip-ova i sortiranja. Forme i dalje ne šalju podatke niti
komuniciraju sa API-jem.

---

## 3. Kako menjati dizajn

- **Primenjeni redizajn:** sve izmene iz UX/UI predloga su u `assets/local/overrides.css`
  (učitan je posle svih originalnih CSS fajlova na svakoj stranici) i u strukturi
  `pages/*.html`. Za dalje iteracije menjaj `overrides.css` i po potrebi HTML markup.
- **Originalni CSS:** fajlovi su u `assets/css/` (minifikovani produkcijski CSS).
  Globalni tokeni (`:root`, boje, spacing, radius, fontovi) su u `assets/css/global-*.css`;
  tema se kontroliše preko `data-theme="light|dark"` i `@media (prefers-color-scheme: dark)`.
- **HTML struktura:** `pages/*.html` su očišćeni DOM snapshot-i (bez Svelte komentara i
  bez originalnih `<script>` tagova). Slobodno menjaj klase, markup i raspored.
- **Navigacija između stranica:** rewrite-ovani su linkovi za preuzete stranice
  (breadcrumb, bottom nav, dashboard kartice za Ispiti / Rezultati / Ispitni rokovi /
  Predmeti / Raspored). Za ostale interne linkove dodat je `data-unavailable` i klik je
  onemogućen (da ne bi slučajno otišao na produkciju ili u 404).
- **Nove stranice:** najlakše ponovnim capture-om iste rute (isti DOM + CSS), pa dodaj
  unos u `index.html` (`PAGES`) i u ovaj README.

> Savet: za iteracije koristi `index.html` + iframe pregled. Ako menjaš CSS, samo osveži
> iframe (ili ceo tab). Za sistemski redizajn prvo izmeni tokene u
> `assets/local/overrides.css` (npr. `:root { --color-primary: ... }`), zatim komponente.

---

## 4. Šta je uključeno, a šta nije

**Uključeno**

- Originalni DOM svake stranice u trenutku nakon učitavanja podataka (bez API poziva u snapshot-u).
- Originalni CSS fajlovi svih komponenti koje stranice koriste.
- Originalne slike (logo, favicon) i svi JS chunk-ovi u `assets/original-js/` (za referencu).
- `data-theme`, `lang="sr-Cyrl"` i osnovni ARIA atributi iz originalnog DOM-a.

**Nije uključeno / ograničenja**

- **Nema API-ja ni autentikacije** — forme, pretraga, sortiranje, tabovi i poslovne akcije
  ne rade; stranice su statični prikazi za dizajn. Originalni JS se ne izvršava jer bi
  zahtevao live API i sesiju. `snapshot.js` samo vizuelno simulira neke interakcije
  (meni naloga, prikaz lozinke, aktivne tabove/chipove, „Детаљи“ na karticama).
- Nisu preuzete stranice koje nisu izabrane (npr. Školarine, Molba, Obaveštenja, Upisi).
- Dinamički dijalog/modal stanja (npr. „Нова молба“) nisu otvarana; stranica je u
  podrazumevanom stanju.
- Podaci u snapshot-ima su stvarni podaci test naloga na dan preuzimanja — vidi napomenu
  o privatnosti na vrhu.
- Snapshot-i su napravljeni u Chromium-u na 1440×900; CSS media query-ji i dalje reaguju na
  širinu iframe-a (mobilne kartice umesto tabela i sl.), ali nisu ponovo testirani na
  realnim iOS/Android browserima.

---

## 5. Tehnički detalji preuzimanja

- **Izvor:** `https://student.etf.bg.ac.rs` (instance `bgetf`, app verzija `5cc2157f`).
- **Vreme:** 20. 12. 2026.
- **Alat:** Playwright (Chromium), DOM `outerHTML` nakon učitavanja podataka.
- **Obrada:** BeautifulSoup — uklonjeni Svelte komentari, originalni `<script>` tagovi i
  `modulepreload` linkovi; CSS linkovi i slike prepisani na lokalne relativne putanje;
  dodati `assets/local/overrides.css` i `assets/local/snapshot.js`; dashboard karticama
  dodat `data-local-href` za lokalnu navigaciju.
- **Mapiranje:** `assets/manifest.json` sadrži listu stranica i mapu
  originalni URL → lokalna putanja za svih 80+ asset zapisa.

## 6. Primenjeni UX/UI redizajn (lokalni prototip)

Redizajn je zasnovan na sopstvenom dizajn sistemu „Emerald Console” u
`assets/local/overrides.css` (tokeni, shell, komponente, stranice i responsive pravila).

- **Paleta:** topla neutralna podloga (`#F3F1EA`), papirne površine (`#FFFEFB`), duboka
  smaragdna primarna boja (`#0B5D4E`), boje akcenata (terakota `#B84F28`, indigo
  `#3B55B3`, oker `#8C5D12`, slate `#3E514B`) i tamna bočna traka (`#0C1F1A`) u svetloj
  temi; u tamnoj temi podloga `#0A110F`, smaragdni akcenat `#74D2BD` i prilagođeni
  kontrasti. Nema gradijenata; boja ima jasnu funkciju i hijerarhiju.
- **Tipografija:** self-hostovani **IBM Plex Sans** (400–600) u `assets/fonts/` (OFL);
  jasna skala naslova (H1 36–54 px, H2 23–26 px, H3 15 px), minimalna veličina teksta
  12 px, tabele i brojevi koriste `tabular-nums`.
- **App shell:** desktop prikaz ima tamnu bočnu traku (logo + nalog + vertikalna
  navigacija + footer) i svetlu radnu površinu sa suptilnim tačkastim uzorkom; ≤1099 px
  prelazi na sticky zaglavlje, account drawer i fiksiranu donju navigaciju. Svaka
  stranica ima `<main>`, page header sa H1, skip link, fokus prsten i vidljiva stanja
  (hover/focus/active/disabled).
- **Početna stranica (nova IA):** tamni emerald hero sa H1 (bez pretrage i sortiranja);
  **5 primarnih funkcionalnosti** u bento mreži — Распоред часова (velika istaknuta
  kartica), Предмети, Испити, Уплате i Обавештења. Traka obaveštenja iznad kartica je
  uklonjena, a opisi akcija i strelice „>“ sa kartica su uklonjeni. Preostalih 19 servisa
  je u levom navbaru na desktopu, grupisanih u celine Испити, Настава, Студије, Обавезе,
  Администрација и Остало; na telefonu/tabletu se iste grupe otvaraju preko dugmeta
  **„Више“** u donjoj navigaciji (bottom sheet). Naslovi grupa su istaknuti (svetliji
  bold caps sa akcentnom crtom i linijom do kraja reda), opcije su uvučene pod naslov, a
  prelazi između grupa su označeni tankim separatorima; isti tretman važi i u „Више“
  sheet-u. Na dnu grupisanog menija (desktop sidebar i „Више“ sheet) stoji istaknuto
  dugme **„Пријави проблем / Bug report“** sa ilustracijom bube u toplom akcentnom
  okviru (za sada je statično u prototipu, bez povezane forme). Kartica Распоред часова na ≥600 px
  prikazuje današnji raspored (izabran prema tekućem danu), Уплате prikazuju stanje
  računa velikim brojem bez labele (`4.850,00 RSD` u anonimizovanom snapshot-u), Обавештења prikazuju broj
  novih obaveštenja sa indikatorom u uglu, a Испити/Предмети prikazuju status „… је у
  току“ samo kada je odgovarajuća aktivnost otvorena. Demo stanje se menja atributima
  `data-new-notices`, `data-exam-open` i `data-subjects-open` na `.home-priority`.
- **Ostale stranice:** Auth ima dvokolonski „brand panel + forma“ layout; tabele na
  769–1280 px imaju sticky akcionu kolonu, na ≤768 px se pretvaraju u kompaktne kartice
  sa `<details>` sekcijom „Детаљи“ (na tabletima u dve kolone); tabovi, filteri, chip-ovi
  i akciona dugmad su ujednačeni kroz Ispiti, Rezultati ispita, Ispitni rokovi, Predmeti
  i Raspored časova. Na ≤768 px Raspored časova prikazuje jedan dan preko tabova
  Пон–Пет (uz strelice na tastaturi), a kartica časa je kompaktan red sa vremenom,
  salom, šifrom predmeta i grupom; nastavnici i oznaka studijskog programa u zagradi
  su uklonjeni sa kartica svih širina, a termini sa više predmeta su razdvojeni u
  zasebne redove. Formati brojeva su na srpskom zapisu (npr. `0,00`, `6,00`).
- **Provereno:** 7 stranica × širine 320–1920 px × svetla/tamna tema — bez horizontalnog
  overflow-a, bez targeta ispod 36 px (44 px na mobilnom), kontrast teksta ≥4,5:1
  (≥3:1 za veliki tekst) i bez grešaka u konzoli; proverene su i interakcije
  („Више“ sheet, tema, drawer naloga, Escape, prikaz lozinke, „Детаљи“, tabovi).

> Napomena: vidljivi tekst je očuvan; jedini novi UI tekst odobren za prototip je
> „Више“ / групни називи у навигацији, „Пријави проблем / Bug report“ dugme,
> „Детаљи“ у склопљивим картицама и технички/a11y labeli (skip link, „Акције“, aria-labeli).

---

### Originalne rute (za poređenje)

```
/ui/auth/
/ui/student/
/ui/student/ispiti
/ui/student/rezultati-ispita
/ui/student/ispitni-rokovi
/ui/student/biranje-predmeta
/ui/student/raspored-casova
```

/* =====================================================================
 * rootedgoods.js — custom frontend JS voor Rooted Goods (rootedgoods.eu)
 * Geladen via Promidata theme naast hun eigen scripts.
 * Last updated: 2026-07-02
 *
 * STRUCTUUR (bijgewerkt -- was verouderd, noemde maar 3 grove items):
 *   SECTIE 0 — TIJDELIJK  : werkpagina's op noindex zetten. Weghalen zodra
 *                           de pagina's uit de lijst verdwenen zijn.
 *   SECTIE 1 — GLOBAL     : 1.1 search overlay, 1.2 header-scroll-gedrag
 *                           (mobiel hide/show, desktop sticky topbar/nav), 1.3 flyout CTA,
 *                           1.4 offerteknop (header-actions), 1.4b nav-main
 *                           zonder title-tooltip, 1.4c offcanvas-menu (mobiel:
 *                           tegel-rij/headline-relabel/snelkoppelingen),
 *                           1.4d mobiel-header logo centreren, 1.4e topbar
 *                           USP-slider (mobiel), 1.4f mobiel zoekbalk (iconen
 *                           vast/auto-focus/sluiten buiten klik), 1.4g wishlist
 *                           zwevende badge (mobiel), 1.5 Cal.com-embed lazy-load,
 *                           1.6 over-ons "Route" (SVG/GSAP), 1.6b over-ons
 *                           hero-fit
 *   SECTIE 2 — HOMEPAGE   : 2.0 productslider-optiepatch, 2.0b slider-CTA verplaatsen
 *                           (mobiel), 2.1 logo-slider, 2.2 productslider
 *                           tegel-click, 2.4 hero-v2 hoogte-fit
 *   SECTIE 3 — PDP        : 3.1 productnaam verplaatsen, 3.2 accordion-default,
 *                           3.2b configurator-stappen open houden, 3.3 staffel-
 *                           prijstabel, 3.4 gallery-zoom-knop
 *
 * `rgOnthulNaFonts()` (voor sectie 2.4) is een gedeelde helper, ook gebruikt door
 * 1.6b -- zie de comment daar voor waarom de rest van die twee niet is samengevoegd.
 *
 * UITGANGSPUNTEN:
 * - Zo min mogelijk JS op PDP/PLP. Alleen functies die NIET zonder JS kunnen.
 * - Geen van de PDP-functies muteert containers die Promidata via XHR
 *   re-rendert: #total-price-bottom-container, #detailed-price-table-container,
 *   #po-informations-container. Anders worden onze wijzigingen weggegooid bij
 *   prijswijzigingen (kleur kiezen, aantal aanpassen, opdruk toevoegen).
 * - Selectors zijn defensief: niets crasht als element niet bestaat.
 * - Page-detection via body class (is-ctl-product) voor expliciete scoping.
 * ===================================================================== */


/* =====================================================================
 * SECTIE 0 — WERKPAGINA'S UIT DE INDEX HOUDEN
 * ---------------------------------------------------------------------
 * TIJDELIJK. Haal de paden hieronder weg zodra de pagina weg is.
 *
 * WAAROM DIT HIER STAAT EN NIET IN SHOPWARE. Gemeten op 4 november 2026:
 * een categoriepagina krijgt van het thema `<meta name="robots"
 * content="index,follow">`, maar een CMS-pagina krijgt `content=""`, leeg.
 * Dat geldt net zo goed voor /over-ons en /eindejaarsgeschenken, dus het is
 * geen vergeten vinkje maar een veld dat voor dit paginatype niet bestaat.
 * Leeg is geen noindex; zo'n pagina mag gewoon geindexeerd worden.
 *
 * WAT DIT WEL EN NIET IS. Google leest een robots-meta die met JavaScript
 * wordt gezet, maar pas als hij de pagina rendert, en dat is later dan het
 * ophalen van de HTML. Dit is dus zwakker dan een tag die de server zelf
 * meestuurt. Het is wat we zonder themabestanden kunnen, niet wat we zouden
 * willen. De echte oplossing staat als C5 in docs/promidata-vragen.md.
 *
 * Een expliciete lijst, geen patroon: zo kan een echte pagina er nooit per
 * ongeluk in vallen. Hernoem je de testpagina, pas dan ook deze lijst aan,
 * anders staat hij ineens weer open.
 * ===================================================================== */
(function () {
  var WERKPADEN = ['/test-page-concepts12'];

  /* Kleine letters aan beide kanten. De URL staat als /Test-page-concepts12
     in Shopware, met een hoofdletter, en een vergelijking op de letter
     precies had dus nooit aangeslagen. (Terzijde: de huisregel is dat
     interne URL's lowercase zijn; deze is dat niet.) */
  var pad = location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (WERKPADEN.indexOf(pad) === -1) return;

  var meta = document.querySelector('meta[name="robots"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'robots');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', 'noindex, nofollow');
})();


/* =====================================================================
 * SECTIE 1 — GLOBAL (alle pagina's)
 * ===================================================================== */

/* ---- 1.1 Search overlay
 * Donkere overlay achter zoekbalk wanneer 'ie focus heeft.
 * DOMContentLoaded: werkt zonder afbeeldingen geladen, draait eerder.
 *
 * Dimt alleen ONDER de header (CSS: overlay start op de headerhoogte vanaf
 * 992px, sectie 6) -- de header zelf (logo, zoekbalk, iconen, categorieën-
 * nav) overlapt de overlay dus nooit meer en blijft altijd licht en
 * klikbaar. Geen DOM-verplaatsing van .header-search meer nodig (die trucs
 * losten precies dít stacking-context-probleem op, dat nu niet meer
 * bestaat omdat er simpelweg geen geometrische overlap meer is). */
document.addEventListener('DOMContentLoaded', function () {
  var searchInput = document.querySelector('.header-search-input');
  var overlay = document.getElementById('searchOverlay');
  if (!searchInput || !overlay) return;

  var sluitTimeoutId = null;

  searchInput.addEventListener('focus', function () {
    if (sluitTimeoutId) { clearTimeout(sluitTimeoutId); sluitTimeoutId = null; }
    overlay.classList.add('active');
  });

  // 150ms timeout: klik op zoekknop heeft tijd om te firen voordat overlay weg is.
  searchInput.addEventListener('blur', function () {
    sluitTimeoutId = setTimeout(function () {
      sluitTimeoutId = null;
      overlay.classList.remove('active');
    }, 150);
  });

  overlay.addEventListener('click', function () {
    overlay.classList.remove('active');
    searchInput.blur();
  });
});


/* ---- 1.2 Header-scroll-gedrag
 * Mobiel/tablet (<992px): .header-main/.nav-main blijven fixed (CSS sectie
 * 3/4, ongewijzigd) -- verbergen bij scroll-naar-beneden, tonen bij
 * scroll-naar-boven, zoals hiervoor.
 * Desktop (>=992px): topbar + header-row zitten in de Shopware-markup
 * allebei in .header-main, dat vanaf hier CSS position:sticky heeft
 * (containing block <body>, lang genoeg om echt te kunnen plakken -- zie
 * de uitgebreide comment in de CSS bij waarom sticky op .header-row zelf
 * NIET werkte). Topbar + .nav-main (los element, geen kind van header-main)
 * schuiven nu SAMEN weg zodra er voorbij een kleine drempel naar BENEDEN
 * gescrold wordt, en komen samen weer terug zodra er ook maar een beetje
 * omhoog gescrold wordt -- header-row zelf blijft te allen tijde zichtbaar
 * (sticky).
 * BELANGRIJK: top (op beide elementen) is een STATISCHE, live gemeten
 * waarde die verder niet meer verandert/animeert. Een eerdere versie liet
 * top zelf heen-en-weer togglen met een CSS-transitie erop -- dat gaf live
 * een kort zichtbaar spleetje bij scroll-omhoog dat pas na een paar
 * seconden weer verdween (layout-thrashing: top is een layout-eigenschap,
 * animeren daarvan op position:sticky dwingt de browser elk frame een
 * herberekening te doen, en dat liep zichtbaar uit de pas). Nu animeert
 * alléén nog transform: translateY (compositor-only, geen layout-
 * herberekening, dus geen desync meer mogelijk) -- header-main en
 * nav-main krijgen daarbij exact dezelfde translateY-waarde wanneer de
 * topbar zichtbaar is, zodat ze gegarandeerd synchroon bewegen.
 * .nav-main verbergt zichzelf (los van de topbar-schuif) via diezelfde
 * transform i.p.v. height/overflow-collapse -- overflow:hidden zou de
 * categorie-dropdown-flyout (die eronder uitklapt) afknippen.
 * passive: true voorkomt dat scroll-performance gehinderd wordt. */
(function () {
  var header = document.querySelector('.header-main');
  var nav = document.querySelector('.nav-main');
  var row = document.querySelector('.header-main .header-row');
  var topBar = document.querySelector('.header-main .top-bar');
  if (!header || !nav || !row) return;

  var lastScroll = 0;
  var threshold = 150;
  var topBarHeight = 0;
  // header-row's live gemeten hoogte gaf ~61px (subpixel-afronding), maar
  // dat 1px verschil met de daadwerkelijk gerenderde 60px was precies het
  // resterende spleetje -- vast op 60px i.p.v. meten lost dat op. Geen
  // aparte meting/variabele meer nodig hiervoor.

  function meetHoogtes() {
    topBarHeight = topBar ? topBar.getBoundingClientRect().height : 0;
    if (window.innerWidth >= 992) {
      // Statisch: header-main plakt altijd met de topbar net buiten beeld;
      // nav-main plakt altijd direct onder header-row (zonder topbar).
      // Wordt hierna nooit meer aangepast -- alleen transform (in
      // desktopGedrag) beweegt nog.
      header.style.top = (-topBarHeight) + 'px';
      nav.style.top = '60px';
    } else {
      // Terug naar mobiel: ook eventuele desktop-transform opruimen, anders
      // wint een leftover inline transform van de mobiele .header-hidden-
      // CSS-regel (inline gaat altijd voor).
      header.style.top = '';
      header.style.transform = '';
      nav.style.top = '';
      nav.style.transform = '';
    }
  }

  function mobielGedrag(current) {
    if (current < threshold) {
      header.classList.remove('header-hidden');
      nav.classList.remove('header-hidden');
      return;
    }
    if (current > lastScroll) {
      header.classList.add('header-hidden');
      nav.classList.add('header-hidden');
    } else {
      header.classList.remove('header-hidden');
      nav.classList.remove('header-hidden');
    }
  }

  function desktopGedrag(current) {
    // Vers meten i.p.v. de gecachte waarden vertrouwen: kan stiekem stale
    // raken (bv. na een webfont-swap). Nu goedkoop -- zet alleen de
    // statische top, geen transitie meer die daardoor kan haperen.
    meetHoogtes();
    // Bewust NA meetHoogtes() pas afbreken op mobiel: die functie moet
    // sowieso draaien om top/transform daar leeg te houden (bv. bij de
    // initiële aanroep hieronder, die niet zelf op breedte checkt). Zonder
    // deze guard zou de transform-logica verderop ook op mobiel draaien en
    // een ongewenste translateY op de fixed mobiele header zetten.
    if (window.innerWidth < 992) return;

    var voorbijDrempel = current > topBarHeight;
    var scrolltNaarBeneden = current > lastScroll;
    var verbergen = voorbijDrempel && scrolltNaarBeneden;

    if (verbergen) {
      // Topbar blijft via de statische top al buiten beeld -- header-main
      // hoeft dus niet verschoven te worden. nav-main schuift zichzelf
      // weg.
      header.style.transform = '';
      nav.style.transform = 'translateY(-100%)';
    } else if (voorbijDrempel) {
      // Alleen hier is de sticky-clamp (top:-topBarHeight) daadwerkelijk
      // actief -- topbar zichtbaar maken door header-main (en nav-main mee,
      // zelfde waarde) een topBarHeight naar beneden te schuiven.
      header.style.transform = 'translateY(' + topBarHeight + 'px)';
      nav.style.transform = 'translateY(' + topBarHeight + 'px)';
    } else {
      // Nog boven de drempel (bv. net geladen, scrollY 0): header/nav staan
      // al in hun natuurlijke, ongestickte positie -- geen transform nodig.
      // Zonder deze tak kreeg de pagina bij load een zichtbaar gat boven de
      // topbar (translateY(topBarHeight) werd dan ten onrechte al gezet).
      header.style.transform = '';
      nav.style.transform = '';
    }
    nav.classList.toggle('nav-hidden', verbergen);
  }

  desktopGedrag(window.scrollY);   // beginstand correct zetten (bv. na een refresh mid-page); meet zelf vers

  window.addEventListener('scroll', function () {
    var current = window.scrollY;
    if (window.innerWidth < 992) mobielGedrag(current);
    else desktopGedrag(current);
    lastScroll = current;
  }, { passive: true });

  window.addEventListener('resize', function () {
    // Bij resize van mobiel naar desktop (of terug) moet de inline top/
    // transform meteen kloppen met het nieuwe breakpoint i.p.v. te wachten
    // op de eerstvolgende scroll. desktopGedrag() meet zelf vers (incl.
    // top) en zet ook meteen de juiste transform; de mobiele tak van
    // meetHoogtes() ruimt bij een resize-naar-mobiel zelf top+transform op.
    if (window.innerWidth >= 992) {
      desktopGedrag(window.scrollY);
    } else {
      meetHoogtes();
    }
  });
})();


/* ---- 1.3 Category flyout — "Bekijk alle producten" CTA toevoegen
 * Berekent dynamisch hoeveel lege spacers nodig zijn om de button in
 * de meest rechter kolom van de grid te plaatsen. */
document.addEventListener('DOMContentLoaded', function () {
  var flyoutContent = document.querySelector('.navigation-flyout-content');
  if (!flyoutContent) return;

  var itemsPerRow = 4;
  var existingCount = flyoutContent.children.length;
  var spacersNeeded = (itemsPerRow - 1 - (existingCount % itemsPerRow) + itemsPerRow) % itemsPerRow;

  for (var i = 0; i < spacersNeeded; i++) {
    var spacer = document.createElement('div');
    spacer.className = 'col-md-3 flyout-spacer';
    flyoutContent.appendChild(spacer);
  }

  var col = document.createElement('div');
  col.className = 'col-md-3 navigation-flyout-category flyout-cta-col';
  col.innerHTML = '<a href="/search?search=" class="btn btn-primary">Bekijk alle producten</a>';
  flyoutContent.appendChild(col);
});


/* ---- 1.4 Offerteknop in de header-actions-rij
 * Stond eerst als tekstlink in de menubalk (.nav-main); nu een compacte
 * .btn.btn-primary vóór het iconen-cluster (wishlist/account/cart) in
 * .header-actions-col, alleen op desktop (>= 992px). Mobiel heeft 'm als
 * primaire CTA in het offcanvas-menu (sectie 1.4c). */
document.addEventListener('DOMContentLoaded', function () {
  var row = document.querySelector('.header-actions-col .row');
  if (!row || window.innerWidth < 992) return;

  var link = document.createElement('a');
  link.href = '/offerte';   // relatief -> werkt op dev én live
  link.className = 'btn btn-primary offerte-link';
  link.title = 'Offerte aanvragen';
  link.textContent = 'Offerte aanvragen';

  var col = document.createElement('div');
  col.className = 'col-auto';
  col.appendChild(link);

  // Vóór het iconen-cluster (eerste col-auto is de wishlist-knop).
  var wishlistCol = row.querySelector('.header-wishlist');
  wishlistCol = wishlistCol ? wishlistCol.closest('.col-auto') : null;
  if (wishlistCol) row.insertBefore(col, wishlistCol);
  else row.appendChild(col);
});


/* ---- 1.4b Nav-main zonder title-tooltip
 * Shopware zet op elk hoofdmenu-item (incl. "Onze categorieën") een
 * title-attribuut -> native browser-tooltip. Overbodig want de tekst staat
 * al zichtbaar in de link zelf; hier gestript. Scope bewust alleen
 * .nav-main-links, niet de account/wishlist/cart-iconknoppen (die HEBBEN
 * geen zichtbare tekst, dus daar is de title wél de enige uitleg) en niet
 * de categorie-flyout-tegels (ander element, niet gevraagd). */
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.nav-main .main-navigation-link[title]').forEach(function (el) {
    el.removeAttribute('title');
  });
});


/* ---- 1.4c Offcanvas-menu (mobiel): uitgelichte tegel-rij (Thema's +
 * Trending + Medewerker merchandise + Events, 2x2) + snelkoppelingen.
 * Vervangt de teruggedraaide §2.1b/c/d (zie CSS-sectie 6b voor de
 * aanleiding). De categorieën-inklap-toggle die hier eerder stond is op
 * verzoek weer verwijderd -- categorieën staan nu gewoon altijd open.
 * .d-none-voorouder (Shopware's eigen cache-node voor de root-lijst)
 * wordt bewust overgeslagen.
 *
 * BUGFIX-GESCHIEDENIS (Ward's melding "tegels zijn nu helemaal weg"), TWEE
 * ronden live onderzoek, beide bevindingen kloppen (voor VERSCHILLENDE
 * momenten in de levenscyclus van het paneel):
 * 1) Bij een VERSE hamburger-klik (nog nooit gedrild) bestaat
 *    .navigation-offcanvas-placeholder niet -- de root-lijst zit dan in
 *    .navigation-offcanvas-overlay-content (0 treffers voor placeholder,
 *    live bevestigd).
 * 2) Na drill-down + "Terug" (bv. .is-home-link, of een categoriepagina
 *    die zelf al gedrild opent) bouwt Shopware wél een verse
 *    .navigation-offcanvas-placeholder met de herstelde root-inhoud --
 *    maar LAAT de oude .navigation-offcanvas-overlay-content (+ een
 *    tweede, animerende .navigation-offcanvas-overlay.has-transition-
 *    kopie) met de VERLATEN gedrilde inhoud gewoon in de DOM staan
 *    (transitie-restanten, geen opruiming). Een kale
 *    panel.querySelector('.navigation-offcanvas-list') pakt dan de EERSTE
 *    match in DOM-volgorde -- dat is de VERLATEN kopie, niet de echte
 *    herstelde root -- en herlabelHeadline/bouwUitgelichteTegels werken
 *    dan stil op de verkeerde (inactieve) lijst; de bezoeker ziet de
 *    kale "categorieën"-headline zonder tegels op de ECHTE (zichtbare)
 *    lijst.
 *
 *    UPDATE: een DERDE wrapper-klasse ontdekt bij het drillen IN een
 *    subcategorie (niet alleen terug uit): .navigation-offcanvas-overlay
 *    (met tijdens de transitie-animatie ook .has-transition). Drie
 *    mogelijke wrappers, soms alle drie tegelijk in de DOM als restant --
 *    een "EERST dit, DAN dat"-prioriteitslijst blijft daarmee fragiel.
 *    offcanvasKlaar() verwerkt daarom nu ELKE .navigation-offcanvas-list
 *    in het paneel (zie daar), i.p.v. te gokken welke ene wrapper "de
 *    juiste" root is.
 *
 * KOERSWIJZIGING (Ward, na live-test): het eerder toegevoegde "altijd
 * automatisch terug-klikken naar het hoofdmenu" (zodat een categoriepagina
 * nooit gedrild opende) voelde niet soepel aan (zichtbare AJAX-sprong bij
 * elke keer openen) -- weer weg. Ook categorieën-met-submenu drillen weer
 * gewoon in (Shopware's eigen, native gedrag) i.p.v. direct door te linken
 * naar de hoofdcategorie -- de eerdere `directeCategorielinks`-truc is
 * daarom volledig verwijderd (loste toevallig ook zichzelf het probleem op
 * dat 'ie ooit bij Shopware's eigen "Terug"-link introduceerde). In plaats
 * daarvan: de tegel-rij hoeft niet meer de bestaande native Thema's-link te
 * "kapen" om te bestaan -- alle 4 tegels worden nu los, met een vaste
 * href, opgebouwd. Dat maakt bouwUitgelichteTegels() onafhankelijk van
 * welke categorie/subcategorie er op dat moment in de lijst staat, dus
 * de tegels verschijnen nu ZOWEL op het hoofdmenu ALS op elke gedrilde
 * subcategorie-lijst (op verzoek: "as long the tiles are there it is
 * fine"). */
document.addEventListener('DOMContentLoaded', function () {
  var QUICKLINKS = [
    { href: '/faq', label: 'Veelgestelde vragen', cta: false },
    { href: '/contact', label: 'Contact', cta: false },
    { href: '/offerte', label: 'Offerte aanvragen', cta: true }
  ];

  function vulSnelkoppelingen(nav) {
    if (nav.dataset.rgQuicklinks) return;
    nav.dataset.rgQuicklinks = '1';
    QUICKLINKS.forEach(function (l) {
      var a = document.createElement('a');
      a.href = l.href;
      a.className = l.cta ? 'rg-offcanvas-cta' : 'rg-offcanvas-quicklink';
      a.textContent = l.label;
      nav.appendChild(a);
    });
  }

  /* Vier uitgelichte tegels in een 2x2-grid bovenaan, allemaal los
     opgebouwd met een vaste href -- geen native link meer "gekaapt" (zie
     de KOERSWIJZIGING-uitleg bovenaan deze sectie), dus onafhankelijk van
     welke lijst (hoofdmenu of een gedrilde subcategorie) 'm bevat. */
  function bouwUitgelichteTegels(list) {
    /* GEEN dataset-vlag op `list` als idempotentie-check: Shopware
       vervangt bij terug-navigeren in een submenu de INHOUD van dit
       element (nieuwe categorie-lijst), maar het element zelf (met z'n
       dataset) blijft bestaan -- de vlag overleefde dus de content-swap
       terwijl de tegels zelf verdwenen waren. Structurele check i.p.v.
       vlag: als de tegel-rij niet meer in de lijst zit, opnieuw bouwen. */
    if (list.querySelector('.rg-offcanvas-featured-row')) return;
    var thema = document.createElement('a');
    thema.href = '/alle-thema-s';
    thema.className = 'rg-offcanvas-tile rg-offcanvas-tile--thema';
    thema.innerHTML =
      '<span class="rg-offcanvas-tile-eyebrow rg-offcanvas-tile-eyebrow--ghost" aria-hidden="true"> </span>' +
      '<span class="rg-offcanvas-tile-title">Shop op thema</span>';

    var trending = document.createElement('a');
    trending.href = '/eindejaarsgeschenken';
    trending.className = 'rg-offcanvas-tile rg-offcanvas-tile--trending';
    trending.innerHTML =
      '<span class="rg-offcanvas-tile-eyebrow">Trending</span>' +
      '<span class="rg-offcanvas-tile-title">Kerst &amp; eindejaar</span>';

    var merchandise = document.createElement('a');
    merchandise.href = '/medewerker-merchandise';
    merchandise.className = 'rg-offcanvas-tile rg-offcanvas-tile--merchandise';
    merchandise.innerHTML = '<span class="rg-offcanvas-tile-title">Medewerker merchandise</span>';

    var events = document.createElement('a');
    events.href = '/events-conferenties';
    events.className = 'rg-offcanvas-tile rg-offcanvas-tile--events';
    events.innerHTML = '<span class="rg-offcanvas-tile-title">Events &amp; conferenties</span>';

    var rij = document.createElement('li');
    rij.className = 'navigation-offcanvas-list-item rg-offcanvas-featured-row';
    var grid = document.createElement('div');
    grid.className = 'rg-offcanvas-featured-grid';
    grid.appendChild(thema);
    grid.appendChild(trending);
    grid.appendChild(merchandise);
    grid.appendChild(events);
    rij.appendChild(grid);

    list.prepend(rij);
  }

  /* Native "categorieën"-headline hergebruikt als label boven de tegel-
     rij (staat er toevallig al precies goed voor, zie CSS-sectie 6c) --
     alleen de tekst hoeft aangepast, geen nieuw element nodig. Verwacht de
     ROOT-scope (.navigation-offcanvas-container of `panel`), zie de
     uitleg bij offcanvasKlaar(). */
  function herlabelHeadline(root) {
    var headline = root.querySelector('.navigation-offcanvas-headline');
    if (headline && !headline.dataset.rgRelabeled) {
      headline.dataset.rgRelabeled = '1';
      headline.textContent = 'Nu populair';
    }
  }

  function offcanvasKlaar() {
    document.querySelectorAll('.offcanvas.navigation-offcanvas').forEach(function (panel) {
      if (panel.closest('.d-none')) return;
      /* Shopware wikkelt een lijst in een VAN DRIE verschillende
         wrapper-klassen, afhankelijk van hoe je bij de huidige weergave
         kwam (live bevestigd, alle drie kunnen tegelijk in de DOM staan
         als transitie-restant): .navigation-offcanvas-overlay-content
         (verse, nog nooit gedrilde opening), .navigation-offcanvas-
         placeholder (na Terug vanuit een drill), .navigation-offcanvas-
         overlay.has-transition (na het drillen IN een subcategorie). In
         plaats van te gokken welke wrapper-klasse nu "de juiste" is:
         ELKE .navigation-offcanvas-list in het paneel bekijken en per
         lijst bepalen of het de ECHTE hoofdmenu-lijst is (wrapper bevat
         GEEN .is-home-link -- "Terug"/"Toon alle categorieën" bestaat
         alleen op een gedrilde subcategorie-weergave). Tegels EN
         headline-relabel ("Nu populair") allebei alleen op het
         hoofdmenu (op verzoek Ward: tegels hoorden alleen op het
         hoofdmenu, niet op een gedrilde subcategorie-lijst -- eerdere
         versie bouwde ze overal, dat is teruggedraaid). */
      panel.querySelectorAll('.navigation-offcanvas-list').forEach(function (list) {
        var wrapper = list.parentElement;
        if (wrapper && !wrapper.querySelector('.is-home-link')) {
          bouwUitgelichteTegels(list);
          herlabelHeadline(wrapper);
        }
      });
      /* Zelfde "elke instantie, niet alleen de eerste match"-aanpak voor de
         snelkoppelingen-balk onderaan (Ward's melding "knoppen soms weg na
         Terug"): net als de lijst-wrappers kan Shopware bij een drill-
         transitie een NIEUWE .navigation-offcanvas-actions inzetten terwijl
         een oude (al gevulde) instantie ergens verweesd blijft hangen --
         panel.querySelector (1 match) kon dan de verkeerde/lege te pakken
         krijgen. querySelectorAll+forEach vult ELKE instantie die nog geen
         dataset.rgQuicklinks heeft, dus welke er ook zichtbaar wordt, hij
         is al gevuld. */
      panel.querySelectorAll('.navigation-offcanvas-actions').forEach(vulSnelkoppelingen);
    });
  }
  offcanvasKlaar();   // dekt het geval dat de offcanvas al (verborgen) in de DOM staat
  document.querySelectorAll('[data-offcanvas-menu="true"]').forEach(function (btn) {
    btn.addEventListener('click', function () { setTimeout(offcanvasKlaar, 0); });
  });

  /* Vangt content-vervanging die Shopware's eigen plugin doet zonder een
     nieuwe hamburger-klik (categorie-drill-down, "Terug" daaruit) -- zie
     de uitleg bovenaan deze sectie. Twee observers, bewust niet één:
     - Het paneel BESTAAT NOG NIET bij DOMContentLoaded (live bevestigd:
       0 treffers voor .offcanvas.navigation-offcanvas vóór de eerste
       hamburger-klik) -- Shopware bouwt 'm pas dan. Een observer die
       alleen bestaande panelen pakt bij page-load zou dus nooit iets
       observeren. Deze buitenste observer zit daarom op <body> zelf
       (bestaat altijd al) en wacht tot het paneel als DIRECT kind
       verschijnt (live bevestigd: paneel hangt rechtstreeks onder body).
     - Zodra het paneel er is, hangt de buitenste observer er een tweede,
       eigen (subtree:true) observer aan op om de INHOUD te volgen -- dat
       vangt zowel de eerste keer als een eventuele latere volledige
       vervanging van het paneel-element zelf (dan verschijnt er gewoon
       een nieuw kind onder body, en de buitenste observer herhaalt zich).
     Alleen de daadwerkelijk toegevoegde nodes per mutatie worden gecheckt
     (geen document-brede query per mutatie) -- zelfde "scoped node scan"-
     patroon als de eerdere INP-fix bij het winkelmandje (Fase 2). */
  function volgPaneel(panel) {
    if (!window.MutationObserver || panel.dataset.rgOffcanvasObserved) return;
    panel.dataset.rgOffcanvasObserved = '1';
    new MutationObserver(offcanvasKlaar).observe(panel, { childList: true, subtree: true });
  }
  document.querySelectorAll('.offcanvas.navigation-offcanvas').forEach(volgPaneel);
  if (window.MutationObserver) {
    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (node.matches && node.matches('.offcanvas.navigation-offcanvas')) {
            offcanvasKlaar();
            volgPaneel(node);
          }
        });
      });
    }).observe(document.body, { childList: true });
  }
});


/* ---- 1.4d Header <992px: logo centreren
 * Hamburger en zoek-toggle/mandje zitten in dezelfde Bootstrap-kolom
 * (.header-actions-col) -- puur CSS kan ze dus niet los van elkaar aan
 * weerszijden van het logo zetten. Kleinst mogelijke ingreep: alleen de
 * hamburger-kolom (bestaand element, click-handler blijft intact) verhuist
 * vóór het logo, één keer. Geen nieuwe wrapper-divs, geen ander element
 * aangeraakt -- bewust een aparte, kleinere functie dan de vorige,
 * teruggedraaide rij-herbouw (die 4 elementen in nieuwe wrappers zette).
 *
 * Was oorspronkelijk <576px-only; op 576-991px (tablet) bleek de hamburger
 * een HELEMAAL ANDER element te zijn dan op mobiel -- niet in
 * .header-actions-col, maar GENEST in .header-search-col (naast de
 * zoekbalk, in een eigen mini-rijtje, breakpoint-gewisseld via Bootstrap's
 * d-none/d-sm-block/d-lg-none). Zonder dit bleef .header-logo-col op
 * tablet z'n eigen volle-breedte-rij (col-12 tot col-lg-auto) claimen en
 * het logo stond dus los boven de rest i.p.v. ertussenin gecentreerd.
 * Beide mogelijke hamburger-kolommen worden hier verplaatst (de niet-
 * actieve is toch display:none, onschadelijk) i.p.v. per breedte te
 * detecteren welke er nu net zichtbaar is.
 *
 * De flex-layout-eigenschappen (flex-wrap/order/width) worden hier via JS
 * inline gezet i.p.v. puur in CSS: het thema blijkt zelf al een !important
 * flex-wrap:wrap op .row te zetten die zelfs een hoge-specificiteit eigen
 * !important-regel versloeg (bevestigd via live debuggen) -- een inline
 * style wint altijd, dat is de enige betrouwbare manier hier.
 *
 * Live gemeld (Ward, real device op /poconfigurator/request/...): op die
 * pagina staat de header soms terug in de kale, ongefixte staat (zoek-
 * icoon naast het logo i.p.v. bij het mandje) -- niet reproduceerbaar via
 * directe navigatie naar exact dezelfde URL (ook niet in een privé-tab,
 * dus geen cache-kwestie), dus vermoedelijk iets in HOE de configurator-
 * flow daar komt (die leunt zwaar op AJAX-content-vervanging, zie de
 * poconfigurator/render-XHR's elders) dat de header-rij's inhoud opnieuw
 * opbouwt ná onze fix. Zelfde categorie bug als het offcanvas-menu
 * hierboven. Was hier gegokt op een 1x-per-paginalevensduur dataset-vlag
 * (rgHamburgerMoved) -- die voorkwam een eventuele HERSTEL-poging na zo'n
 * reset. Nu: geen vlag meer, puur structureel bepalen of de hamburger nog
 * in z'n GEFIXTE positie staat (buiten .header-actions-col, vóór het
 * logo) -- zo niet, gewoon opnieuw toepassen. Alle stappen hieronder zijn
 * sowieso al idempotent (dezelfde inline waarde nogmaals zetten is een
 * no-op), dus opnieuw draaien op een AL gefixte header kost niets. Een
 * MutationObserver herhaalt de fix zodra de header-rij van binnen
 * verandert, ongeacht de exacte oorzaak. */
document.addEventListener('DOMContentLoaded', function () {
  function pasHeaderMobielAan() {
    if (window.innerWidth >= 992) return;
    var headerRow = document.querySelector('.header-row');
    if (!headerRow) return;
    var logoCol = headerRow.querySelector('.header-logo-col');
    var actionsCol = headerRow.querySelector('.header-actions-col');
    var searchCol = headerRow.querySelector('.header-search-col');
    // Mobiel (<576px): hamburger zit in .header-actions-col. Tablet
    // (576-991px): GENEST in .header-search-col, naast (niet in) de
    // zoekbalk-collapse. Matcht bewust NIET meer zodra de kolom al
    // verhuisd is (dan zit 'ie niet meer in .header-actions-col/
    // .header-search-col) -- dat IS het structurele "al gefixt"-signaal.
    var mobielHamburgerCol = headerRow.querySelector('.header-actions-col .col.d-sm-none:has(.menu-button)');
    var tabletHamburgerCol = headerRow.querySelector('.header-search-col .col-sm-auto.d-none.d-sm-block.d-lg-none');
    if (!logoCol || !actionsCol || !searchCol || (!mobielHamburgerCol && !tabletHamburgerCol)) return;

    function zet(el, eigenschap, waarde) {
      el.style.setProperty(eigenschap, waarde, 'important');
    }
    // Belangrijk: EERST de tablet-hamburger-kolom uit .header-search-col
    // halen, VOORDAT searchCol hieronder op width:0 wordt gezet -- anders
    // verdwijnt de tablet-hamburger mee de collapse in.
    [mobielHamburgerCol, tabletHamburgerCol].forEach(function (col) {
      if (!col) return;
      col.classList.add('rg-header-hamburger-slot');
      zet(col, 'order', '1');
      zet(col, 'flex', '0 0 auto');
      zet(col, 'width', 'auto');
      headerRow.insertBefore(col, logoCol);
    });

    /* .header-row's eigen padding (2rem/32px links+rechts, bedoeld voor
       desktop) laat op een smal scherm te weinig ruimte over voor het logo
       (natuurlijke breedte ~157px bij de vaste 26px-hoogte) -- hier verkleind
       zodat het logo niet meer over de zoek-/mandje-iconen heen overlapt. */
    zet(headerRow, 'padding-left', '0.75rem');
    zet(headerRow, 'padding-right', '0.75rem');
    zet(headerRow, 'flex-wrap', 'nowrap');
    zet(logoCol, 'order', '2');
    zet(logoCol, 'flex', '1 1 0');
    zet(logoCol, 'min-width', '0');
    zet(logoCol, 'width', 'auto');
    zet(actionsCol, 'order', '3');
    zet(actionsCol, 'flex', '0 0 auto');
    zet(actionsCol, 'width', 'auto');
    zet(searchCol, 'order', '4');
    zet(searchCol, 'flex', '0 0 0');
    zet(searchCol, 'width', '0');
    zet(searchCol, 'padding', '0');
    zet(searchCol, 'overflow', 'hidden');

    /* Zodra de zoekbalk opengeklapt wordt: alle geforceerde inline-waarden
       weer loslaten, zodat het bestaande (ongewijzigde) zoek-collapse-gedrag
       gewoon zijn eigen volle-breedte-rij kan pakken. Eigen dataset-vlag
       (niet de hele-functie-vlag hierboven) zodat dit specifiek deel -- dat
       NIET zomaar herhaalbaar is, addEventListener zou anders per herstel-
       poging een extra listener stapelen -- maar 1x per collapse-element
       gebeurt, ook als de rest van de functie wél opnieuw draait. */
    var zoekCollapseEl = searchCol.querySelector('.collapse');
    if (zoekCollapseEl && !zoekCollapseEl.dataset.rgCollapseListeners) {
      zoekCollapseEl.dataset.rgCollapseListeners = '1';
      zoekCollapseEl.addEventListener('show.bs.collapse', function () {
        headerRow.style.removeProperty('flex-wrap');
        searchCol.style.removeProperty('order');
        searchCol.style.removeProperty('flex');
        searchCol.style.removeProperty('width');
        searchCol.style.removeProperty('padding');
        searchCol.style.removeProperty('overflow');
      });
      zoekCollapseEl.addEventListener('hidden.bs.collapse', function () {
        zet(headerRow, 'flex-wrap', 'nowrap');
        zet(searchCol, 'order', '4');
        zet(searchCol, 'flex', '0 0 0');
        zet(searchCol, 'width', '0');
        zet(searchCol, 'padding', '0');
        zet(searchCol, 'overflow', 'hidden');
      });
    }
  }

  pasHeaderMobielAan();
  if (window.MutationObserver) {
    var headerRowVoorObserver = document.querySelector('.header-row');
    if (headerRowVoorObserver) {
      new MutationObserver(pasHeaderMobielAan).observe(headerRowVoorObserver, { childList: true, subtree: true });
    }
  }
});


/* ---- 1.4f Mobiel zoekbalk: iconen blijven staan + auto-focus + sluiten
 * buiten klik
 * Drie losstaande symptomen, één oorzaak/plek: het thema's eigen
 * "col-12 order-2 col-sm order-sm-1"-klasse op .header-search-col komt
 * weer bovendrijven zodra 1.4d hierboven bij het OPENEN van de collapse
 * z'n eigen geforceerde order:4 loslaat -- die order:2 valt toevallig
 * samen met de eveneens geforceerde order:2 op .header-logo-col. Bij een
 * orde-gelijkspel beslist de DOM-volgorde binnen de flex-rij, en
 * .header-actions-col (order:3, ná die gelijkspel-groep) kan daardoor niet
 * meer op dezelfde regel als hamburger+logo blijven staan zodra de
 * zoekbalk (die zelf een volle-breedte regel opeist) naar een tweede regel
 * wrapt -- 'ie wrapt zelf mee naar een DERDE regel, precies het "iconen
 * springen onder de zoekbalk"-symptoom.
 * Fix: de rust-positie van de iconen-kolom TEN OPZICHTE VAN .header-row
 * wordt hier één keer bij page-load gemeten (dus altijd de correcte,
 * dichte stand -- geen afhankelijkheid van de volgorde waarin verschillende
 * 'show.bs.collapse'-listeners op hetzelfde element vuren). Bij het openen
 * van de zoekbalk wordt de kolom daarmee uit de flex-flow gehaald
 * (position:absolute, gepind op exact die gemeten waarde) zodat 'ie
 * geometrisch nooit meer kan meewrappen, ongeacht wat er met de zoekbalk
 * zelf gebeurt. Bij sluiten weer terug in de flow.
 * Auto-focus: het thema focust de input kennelijk pas ná de collapse-
 * animatie (of async) -- op iOS opent het toetsenbord alleen als focus()
 * nog SYNCHROON binnen dezelfde tik-gebeurtenis valt. 'show.bs.collapse'
 * vuurt synchroon zodra de toggle-klik 'm aanzet (nog vóór de eigen
 * hoogte-animatie start), dus een eigen focus() daar hangt gegarandeerd
 * nog in dezelfde gebruikers-gesture-keten als de tik.
 * Sluiten buiten klik: één document-brede klik-listener sluit de collapse
 * zodra er ergens BUITEN de zoekkolom of de toggle-knop geklikt wordt --
 * dekt zowel de bestaande dim-overlay (sectie 1.1) als de rest van de
 * pagina (header zelf incluis). hide() nogmaals aanroepen terwijl 'ie al
 * dicht is, is een no-op in Bootstrap. */
document.addEventListener('DOMContentLoaded', function () {
  var headerRow = document.querySelector('.header-row');
  var searchCol = headerRow ? headerRow.querySelector('.header-search-col') : null;
  var actionsCol = headerRow ? headerRow.querySelector('.header-actions-col') : null;
  var searchCollapseEl = document.getElementById('searchCollapse');
  var searchInput = document.querySelector('.header-search-input');
  var toggleBtns = document.querySelectorAll('.search-toggle-btn');
  if (!headerRow || !searchCol || !actionsCol || !searchCollapseEl || !searchInput || window.innerWidth >= 992) return;

  // Eén keer gemeten in de gesloten rust-stand -- zie uitleg hierboven.
  var rowRect = headerRow.getBoundingClientRect();
  var actionsRect = actionsCol.getBoundingClientRect();
  var pinTop = actionsRect.top - rowRect.top;
  var pinRight = rowRect.right - actionsRect.right;

  searchCollapseEl.addEventListener('show.bs.collapse', function () {
    if (window.innerWidth >= 992) return;
    actionsCol.style.setProperty('position', 'absolute', 'important');
    actionsCol.style.setProperty('top', pinTop + 'px', 'important');
    actionsCol.style.setProperty('right', pinRight + 'px', 'important');
    actionsCol.style.setProperty('left', 'auto', 'important');
    actionsCol.style.setProperty('z-index', '720', 'important');
    searchInput.focus();
  });

  searchCollapseEl.addEventListener('hidden.bs.collapse', function () {
    actionsCol.style.removeProperty('position');
    actionsCol.style.removeProperty('top');
    actionsCol.style.removeProperty('right');
    actionsCol.style.removeProperty('left');
    actionsCol.style.removeProperty('z-index');
  });

  document.addEventListener('click', function (e) {
    if (window.innerWidth >= 992) return;
    if (!searchCollapseEl.classList.contains('show')) return;
    if (searchCol.contains(e.target)) return;
    var opToggle = false;
    toggleBtns.forEach(function (btn) { if (btn.contains(e.target)) opToggle = true; });
    if (opToggle) return;
    if (window.bootstrap && window.bootstrap.Collapse) {
      window.bootstrap.Collapse.getOrCreateInstance(searchCollapseEl).hide();
    }
  });
});


/* ---- 1.4g Wishlist — zwevende badge rechtsonder (<992px)
 * De header zelf heeft al een wishlist-icoon (.header-wishlist, met een
 * :empty-badge-truc die 'm toont zodra er iets in zit) -- maar dat zit op
 * mobiel in de toch al krappe actie-rij (naast de net-gefixte zoek-toggle
 * en het mandje). Losse, zwevende knop rechtsonder is duidelijker en
 * botst nergens mee: zelfde hoek als Shopware's eigen "naar boven"-knop
 * (.scroll-up-button), erboven gestapeld.
 * Positie: .scroll-up-button zet zijn eigen `bottom` als INLINE style
 * (live bevestigd: schuift omhoog zolang de cookie-banner openstaat) --
 * geen vaste waarde dus. Een MutationObserver op die stijl zet een CSS-
 * variabele (--rg-scrollup-bottom) die de CSS hierboven gebruikt om altijd
 * correct erboven te blijven staan, ongeacht die dynamiek.
 * Inhoud: de bestaande .header-wishlist-knop wordt gekloond (hergebruikt
 * href + hart-icoon-svg, geen eigen markup verzinnen) i.p.v. clone Shopware's
 * PluginManager bindt 'm niet opnieuw, maar dat hoeft ook niet -- het is
 * een kale link naar /wishlist, geen interactief widget. De teller wordt
 * apart gesynchroniseerd (leeg = knop verborgen) vanaf de ORIGINELE,
 * levende badge in de header, die Shopware's eigen WishlistWidgetPlugin
 * wél live bijhoudt. */
document.addEventListener('DOMContentLoaded', function () {
  if (window.innerWidth >= 992) return;
  var bron = document.querySelector('.header-wishlist');
  var scrollUpBtn = document.querySelector('.scroll-up-button');
  if (!bron) return;

  var float = bron.cloneNode(true);
  float.classList.add('rg-wishlist-float');
  var floatBadge = float.querySelector('.header-wishlist-badge');
  document.body.appendChild(float);

  function syncBadge() {
    var bronBadge = bron.querySelector('.header-wishlist-badge');
    if (!bronBadge || !floatBadge) return;
    floatBadge.textContent = bronBadge.textContent;
    float.style.display = bronBadge.textContent.trim() ? 'flex' : 'none';
  }
  syncBadge();
  var badgeObs = new MutationObserver(syncBadge);
  var bronBadgeEl = bron.querySelector('.header-wishlist-badge');
  if (bronBadgeEl) badgeObs.observe(bronBadgeEl, { childList: true, characterData: true, subtree: true });

  if (scrollUpBtn) {
    function syncPositie() {
      document.documentElement.style.setProperty('--rg-scrollup-bottom', getComputedStyle(scrollUpBtn).bottom);
    }
    syncPositie();
    new MutationObserver(syncPositie).observe(scrollUpBtn, { attributes: true, attributeFilter: ['style'] });
  }
});


/* ---- 1.4e Topbar USP-slider (mobiel/tablet <992px)
 * Verticale slide-up-cycler i.p.v. de eerder teruggedraaide horizontale
 * marquee (zie CSS-sectie 5 voor de aanleiding). Simpeler en robuuster:
 * vaste regelhoogte, geen breedte-/naad-berekening -- alleen een
 * transform:translateY die twee elementen tegelijk verplaatst. Bouwt de
 * viewport 1x uit de bestaande 4 USP-containers (leest de content, geen
 * herhaalde DOM-queries per cyclus) en zet daarna gewoon een interval. */
document.addEventListener('DOMContentLoaded', function () {
  var ext = document.querySelector('.top-bar-nav .top-bar-nav-extension');
  if (!ext || document.querySelector('.rg-usp-slider')) return;

  var usps = [];
  ext.querySelectorAll('.top-bar-container').forEach(function (c) {
    if (c.classList.contains('container--5')) return;
    var html = c.innerHTML.trim();
    if (html) usps.push(html);
  });
  if (usps.length < 2) return;

  var viewport = document.createElement('div');
  viewport.className = 'rg-usp-slider';
  viewport.setAttribute('aria-live', 'off');   // decoratief, geen a11y-aankondigingen per wissel

  var huidig = document.createElement('div');
  huidig.className = 'rg-usp-slider-item';
  huidig.innerHTML = usps[0];
  viewport.appendChild(huidig);
  ext.parentNode.insertBefore(viewport, ext.nextSibling);

  var index = 0;
  setInterval(function () {
    index = (index + 1) % usps.length;

    var nieuw = document.createElement('div');
    nieuw.className = 'rg-usp-slider-item rg-usp-slider-item--incoming';
    nieuw.innerHTML = usps[index];
    viewport.appendChild(nieuw);

    // Force reflow zodat de --incoming startpositie echt gerenderd is
    // vóórdat de animate-klasse (met transition) erbij komt -- anders
    // ziet de browser het als 1 stap en is er niks te animeren.
    void nieuw.offsetHeight;

    huidig.classList.add('rg-usp-slider-item--animate', 'rg-usp-slider-item--outgoing');
    nieuw.classList.add('rg-usp-slider-item--animate');
    nieuw.classList.remove('rg-usp-slider-item--incoming');

    var oud = huidig;
    huidig = nieuw;
    setTimeout(function () { oud.remove(); }, 550);
  }, 3500);
});


/* ---- 1.5 Cal.com kennismakingsgesprek — standaard element-click pop-up
 * Cal's standaard embed: elementen met data-cal-link openen de pop-up en cal
 * onderdrukt de navigatie zelf (het eerdere dubbele venster kwam puur door
 * target="_blank", die is weg). Enige toevoeging: embed.js LUI laden
 * (hover/focus/idle) i.p.v. op elke paint, en alleen op pagina's met zo'n knop
 * -> geen CWV-impact. De href blijft als fallback (opent de cal.com-pagina als
 * embed.js nog niet geladen is bij de klik). */
(function () {
  if (!document.querySelector('[data-cal-link]')) return;
  var started = false;
  function start() {
    if (started) return; started = true;
    (function (C, A, L) { var p = function (a, ar) { a.q.push(ar); }; var d = C.document; C.Cal = C.Cal || function () { var cal = C.Cal; var ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { var api = function () { p(api, arguments); }; var namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); } else p(cal, ar); return; } p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
    Cal("init", "kennismakingsgesprek", { origin: "https://app.cal.com" });
    Cal.config = Cal.config || {};
    Cal.config.forwardQueryParams = true;
    Cal.ns.kennismakingsgesprek("ui", { theme: "light", cssVarsPerTheme: { light: { "cal-brand": "#ad6331" } }, hideEventTypeDetails: false, layout: "month_view" });
    // Meting: een geboekt kennismakingsgesprek wordt een eigen dataLayer-event
    // (belafspraak_gepland), zodat GTM het naar GA4 en Ads kan sturen. Geen
    // persoonsgegevens meesturen: alleen dat er geboekt is en op welke pagina.
    Cal.ns.kennismakingsgesprek("on", {
      action: "bookingSuccessful",
      callback: function () {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: "belafspraak_gepland", cal_namespace: "kennismakingsgesprek", pagina: location.pathname });
      }
    });
  }
  document.querySelectorAll('[data-cal-link]').forEach(function (el) {
    el.addEventListener('pointerenter', start, { once: true });
    el.addEventListener('focus', start, { once: true });
    // Triggers hebben geen href (geen navigatie) -> Enter/Space toegankelijk maken.
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    });
  });
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 4000 });
  else window.addEventListener('load', function () { setTimeout(start, 1500); });
})();

/* ---- 1.5b Offerteformulier — verzendknop-label overschrijven
 * Het knop-label ("Versturen") komt uit het sitewide formulier-onderdeel
 * (Shopware form-builder) en wordt gedeeld met o.a. het contactformulier
 * -- aanpassen in de form-instellingen zou dus overal veranderen. EERST
 * gescoped op .block-cioform-container, maar dat bleek een generieke
 * wrapper-class voor ELK custom-formulier (ook het contactformulier kreeg
 * zo per ongeluk hetzelfde label). Daarna op het pad /offerte, maar dan
 * kreeg een offerteformulier op een andere pagina weer "Versturen".
 * Nu op het formulier zelf: de verborgen cioFormId van het offerteformulier.
 * Dezelfde id staat ook in GTM (trigger "Verzending offerte aanvraag
 * formulier"), dus waar dit label staat, telt het ook als generate_lead.
 * Echte tekst-node (geen CSS-content-trucje) -> blijft correct voor
 * screenreaders. */
(function () {
  var OFFERTE_FORM_ID = '018e5c1092a47207896e05675fea9324';
  document.querySelectorAll('.block-cioform-container form').forEach(function (form) {
    var id = form.querySelector('input[name="cioFormId"]');
    if (!id || id.value !== OFFERTE_FORM_ID) return;
    var btn = form.querySelector(':scope > button[type="submit"]');
    if (btn) btn.textContent = 'Vraag offerte aan';
  });
})();


/* ---- 1.5c Contact-/offerteformulier — type + autocomplete op velden
 * Uit de AI-signalen-audit: velden hadden geen type="email"/"tel" (dus
 * verkeerd mobiel toetsenbord) en geen autocomplete (geen browser-
 * invulsuggesties) -- een menselijke developer zet dit vrijwel altijd,
 * dus het ontbreken ervan was letterlijk een van de gevonden signalen.
 * Gecheckt in Shopware's eigen formulierveld-instelling (Ward's
 * screenshot): de "Type"-dropdown daar biedt alleen text/multiline_text/
 * file/select/select_salutation/select_country/date -- geen email/tel,
 * dus niet oplosbaar in de admin. Vandaar hier gepatcht, gescoped op
 * dezelfde .block-cioform-container/#request-offer-container die 1.5b
 * ook gebruikt (geldt voor zowel /contact als /offerte, twee losse
 * formulier-instanties met andere technische veldnamen per instantie --
 * vandaar de losse regels i.p.v. één generieke naam-op-patroon-match).
 * [name$="firstName"] i.p.v. [name="firstName"]: het veld op /contact
 * heeft live een voorloop-spatie in z'n name-attribuut (Shopware-
 * formulierbouwer-eigenaardigheid, geen typfout van ons) -- "eindigt op"
 * i.p.v. exacte match werkt ongeacht die spatie. */
document.addEventListener('DOMContentLoaded', function () {
  var VELDEN = [
    { selector: '[name="request-name"]', autocomplete: 'name' },
    { selector: '[name$="firstName"]', autocomplete: 'name' },
    { selector: '[name="request-email"]', type: 'email', autocomplete: 'email' },
    { selector: '[name="email"]', type: 'email', autocomplete: 'email' },
    { selector: '[name="request-company"]', autocomplete: 'organization' },
    { selector: '[name="phone"]', type: 'tel', autocomplete: 'tel' }
  ];
  document.querySelectorAll('.block-cioform-container, #request-offer-container').forEach(function (form) {
    VELDEN.forEach(function (v) {
      var el = form.querySelector(v.selector);
      if (!el) return;
      if (v.type) el.type = v.type;
      if (v.autocomplete) el.setAttribute('autocomplete', v.autocomplete);
    });
  });
});


/* ---- 1.5d Landing Pages — self-canonical
 * Shopware's "Landing Page"-controller (thema-pagina's, /offerte,
 * /alle-thema-s e.d., herkenbaar aan body.is-ctl-landingpage) genereert
 * GEEN <link rel="canonical"> -- live bevestigd op meerdere pagina's
 * (categorie-pagina's krijgen 'm wél automatisch server-side, dit
 * paginatype niet). Een sitebrede/configureerbare fix kost bij Promidata
 * €900 -- voor nu te gortig, dit is de gratis tussenoplossing. Query-
 * string bewust weggelaten (location.pathname, niet .href): robots.txt
 * staat crawlen van ?gclid=/?utm_source=/?utm_medium=-varianten toe (voor
 * Ads-doeleinden), dus zonder dit zou een canonical met querystring
 * zo'n tracking-variant als "de" URL kunnen aanwijzen i.p.v. de schone.
 * Google's voorkeur is een canonical in de ruwe HTML, maar hun crawler
 * rendert JS en pikt een JS-canonical in de praktijk vrijwel altijd op --
 * geen garantie, wel beter dan helemaal niks. */
document.addEventListener('DOMContentLoaded', function () {
  if (!document.body.classList.contains('is-ctl-landingpage')) return;
  if (document.querySelector('link[rel="canonical"]')) return;
  var link = document.createElement('link');
  link.rel = 'canonical';
  link.href = location.origin + location.pathname;
  document.head.appendChild(link);
});


/* ---- 1.5e Homepage — Organization + WebSite structured data
 * blokken/rootedgoods.html plakt dit ook als <script type="application/
 * ld+json"> in een CMS HTML-blok -- live bevestigd (sep 2026) dat
 * Shopware dat er bij het opslaan uitstript op de homepage specifiek
 * (de rest van hetzelfde blok, zoals de search-overlay-div, overleefde
 * wél). Promidata heeft eerder al head-injection-toegang tot het thema
 * geweigerd (zie project-notitie), dus geen alternatief injectiepunt
 * beschikbaar buiten JS om. Dubbele-injectie-guard: als het CMS-blok
 * het bij een volgende Shopware-versie tóch overleeft, wint de server-
 * side versie gewoon (deze slaat dan zichzelf over). */
document.addEventListener('DOMContentLoaded', function () {
  if (!document.body.classList.contains('is-act-home')) return;
  if (document.querySelector('script[type="application/ld+json"]')) return;
  [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Rooted Goods',
      url: 'https://rootedgoods.eu',
      logo: 'https://rootedgoods.eu/media/2a/71/e6/1786449349/Logo%20Rooted.svg',
      description: 'Rooted Goods personaliseert premium producten van Europese makers met jouw logo. Relatiegeschenken gemaakt in Europa.'
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Rooted Goods',
      url: 'https://rootedgoods.eu',
      potentialAction: {
        '@type': 'SearchAction',
        target: 'https://rootedgoods.eu/search?search={search_term_string}',
        'query-input': 'required name=search_term_string'
      }
    }
  ].forEach(function (data) {
    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  });
});


/* =====================================================================
 * SECTIE 2 — HOMEPAGE
 * Selectors zijn unieke homepage-classes (.home-productslider, .logo-slider).
 * Op andere pagina's faalt querySelector veilig.
 * ===================================================================== */

/* ---- 2.0 Productslider — opties herschrijven vóór plugin-init
 * Promidata's TinySlider draait standaard met loop:true → er worden
 * kloon-tegels toegevoegd, waardoor er links van de eerste kaart altijd
 * een halve tegel "gluurt". Bambook lost dit op door simpelweg NIET te
 * loopen (geen clones, prev-knop disabled bij start, schone linkerrand,
 * echte bleed naar de schermrand).
 *
 * Ook hier gepatcht:
 * - mouseDrag:true — de block-instelling had 'm op false staan (admin-
 *   config), dus slepen deed nooit iets, los van onze CSS.
 *
 * Aantal tegels: de block-opties hebben GEEN items/responsive (geverifieerd
 * via console-dump: alleen productboxMinWidth:"300px" + gutter:30). De plugin
 * rekent items = floor(sliderbreedte / (productboxMinWidth + gutter)). Een
 * kale items:4 of responsive-config wordt dus genegeerd. De echte hendel is
 * productboxMinWidth, die we hieronder verlagen naar 250px zodat er ook op
 * laptop 4 passen (zie de uitleg bij de patch).
 *
 * Wij herschrijven de slider-opties VOORDAT de plugin ze leest. Een
 * MutationObserver vangt het element zodra het tijdens het parsen in de
 * DOM verschijnt — ruim vóór de plugin-init op DOMContentLoaded. Idempotent
 * + defensief (niets crasht als de structuur afwijkt).
 *
 * LET OP: dit moet vóór plugin-init draaien, dus GEEN DOMContentLoaded-wrap. */
(function () {
  function patchOptions(el) {
    if (!el || el.dataset.rgLoopPatched) return false;
    var raw = el.getAttribute('data-product-slider-options');
    if (!raw) return false;
    var opts;
    try { opts = JSON.parse(raw); } catch (e) { return false; }
    opts.slider = opts.slider || {};
    opts.slider.loop = false;       // geen clones meer
    opts.slider.rewind = false;     // niet terugspringen naar begin
    opts.slider.mouseDrag = true;   // block-instelling had 'm uit

    /* 4 tegels op laptop én desktop. De plugin bepaalt het aantal via
       items = floor(sliderbreedte / (productboxMinWidth + gutter)). Met de
       standaard 300+30=330px paste er op laptop (~1200-1270px slider) maar 3.
       Verlaagd naar 250+30=280px: laptop floor(~1230/280)=4, en desktop
       (geboxed op max ~1360px, nooit breder) floor(1360/280)=4 -> nooit 5.
       Schaalt daaronder netjes terug naar 3/2/1. Op telefoonbreedte gaf dat
       exact 1 volle-breedte tegel -- geen enkele hint dat het een slider is.
       Kleinere waarde specifiek onder 576px: 2 tegels zichtbaar (met de nu
       ook zichtbare pijl duidelijk genoeg dat er meer te zien is). */
    opts.productboxMinWidth = window.innerWidth < 576 ? '130px' : '250px';
    // Iets minder ruimte tussen de tegels op mobiel (was overal 30px, oogde
    // op smalle schermen extra breed t.o.v. de al platter gemaakte tegels).
    if (window.innerWidth < 576) opts.slider.gutter = 16;

    el.setAttribute('data-product-slider-options', JSON.stringify(opts));
    el.dataset.rgLoopPatched = '1';
    return true;
  }

  var SELECTOR = '.home-productslider [data-product-slider-options]';

  function scanNode(root, hits) {
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches(SELECTOR) && patchOptions(root)) hits.push(root);
    if (root.querySelectorAll) {
      root.querySelectorAll(SELECTOR).forEach(function (el) {
        if (patchOptions(el)) hits.push(el);
      });
    }
  }

  // 1. Direct proberen (als het element al geparsed is).
  var hits = [];
  document.querySelectorAll(SELECTOR).forEach(function (el) {
    if (patchOptions(el)) hits.push(el);
  });

  /* 2. En opvangen zodra het verschijnt, vóór de plugin het leest.
     PERF: dit draaide voorheen op ELKE pagina (niet alleen de homepage,
     waar het element daadwerkelijk voorkomt) en deed bij ELKE DOM-mutatie
     tijdens het parsen een volledige document-brede querySelectorAll --
     tientallen/honderden keren tijdens een normale pageload, precies het
     patroon dat de pre-golive-audit als zwaarste INP-post aanmerkte. Nu:
     alleen de daadwerkelijk toegevoegde nodes per mutatie checken, en de
     observer meteen stoppen zodra het element gevonden is (bestaat max 1x
     per pagina) i.p.v. te wachten tot window.load. */
  if (!hits.length && window.MutationObserver) {
    var obs = new MutationObserver(function (mutations) {
      var found = [];
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) { scanNode(node, found); });
      });
      if (found.length) obs.disconnect();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('load', function () { obs.disconnect(); });
  }
})();


/* ---- 2.0b Product-slider "bekijk alle"-link naar onder de tegels (mobiel)
 * De titel + "Bekijk alle producten"-link (.rg-cat-head) zitten samen in
 * één tekstblok VOOR de slider -- puur CSS kan de link niet apart naar ná
 * een latere sibling verplaatsen zonder ook de titel mee te nemen. Alleen
 * de link zelf verhuist (titel blijft staan), en wordt een volwaardige
 * knop i.p.v. de kale tekstlink-met-pijl (die viel op mobiel te veel weg
 * onder de tegels). Alleen <576px: op tablet/desktop blijft 'm gewoon
 * bovenaan naast de titel staan. */
document.addEventListener('DOMContentLoaded', function () {
  if (window.innerWidth >= 576) return;
  document.querySelectorAll('.cms-block-product-slider').forEach(function (slider) {
    var textBlock = slider.previousElementSibling;
    if (!textBlock || !textBlock.classList.contains('cms-block-text')) return;
    var link = textBlock.querySelector('.rg-cat-head__link');
    if (!link || link.dataset.rgMoved) return;
    link.dataset.rgMoved = '1';
    link.classList.remove('rg-cat-head__link');
    link.classList.add('btn', 'btn-primary', 'rg-slider-cta-moved');
    slider.parentNode.insertBefore(link, slider.nextSibling);
  });
});


/* ---- 2.0c Productslider vorige/volgende-knoppen — toegankelijke naam
 * Promidata's eigen .base-slider-controls-prev/-next-knoppen hebben geen
 * tekst en geen aria-label (alleen een decoratief pijl-icoon) -- voor
 * screenreaders "niets" (Lighthouse: "Buttons do not have an accessible
 * name"). Zelfde MutationObserver-vangnet als sectie 2.0: knoppen bestaan
 * al bij DOMContentLoaded op de meeste pagina's, maar een async-geladen
 * slider (bv. verderop de pagina) kan ze pas later toevoegen. */
document.addEventListener('DOMContentLoaded', function () {
  function labelKnoppen(root) {
    root.querySelectorAll('.base-slider-controls-prev').forEach(function (btn) {
      if (!btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', 'Vorige');
    });
    root.querySelectorAll('.base-slider-controls-next').forEach(function (btn) {
      if (!btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', 'Volgende');
    });
  }
  labelKnoppen(document);
  if (window.MutationObserver) {
    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) labelKnoppen(node.parentNode || document);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
});


/* ---- 2.1 Logo slider — Shopware carousel vervangen door continue scroll
 * DOMContentLoaded i.p.v. window.load: img.src is de resolved attribuutwaarde
 * en staat er al zodra het element geparsed is — de afbeelding hoeft niet
 * gedownload te zijn. window.load wacht op ALLE resources op de pagina
 * (incl. hero-beelden), waardoor de onbewerkte Shopware-carousel eerst even
 * zichtbaar flitst voor de swap. Dit haalt die flits weg. */
document.addEventListener('DOMContentLoaded', function () {
  var carousel = document.querySelector('.logo-slider .cms-element-custom-cms-slider');
  if (!carousel) return;

  var items = carousel.querySelectorAll('.carousel-item');
  if (!items.length) return;

  // Verzamel unieke logo afbeeldingen — over ALLE slides, niet alleen de
  // eerste (elk .carousel-item is hier één los logo, dus scoped op de
  // eerste items alleen liet alle andere merken weg -> band toonde alsmaar
  // hetzelfde ene logo herhaald).
  var images = [];
  var seen = [];
  items.forEach(function (item) {
    item.querySelectorAll('.card-img img').forEach(function (img) {
      if (!seen.includes(img.src)) {
        seen.push(img.src);
        images.push({ src: img.src, alt: img.alt });
      }
    });
  });

  // Bouw scroll-track. Set is verdubbeld voor naadloze loop.
  // 100s (was 50s): vaste animatie-DUUR over een variabele track-BREEDTE
  // (hangt af van het aantal logo's) betekent dat meer logo's dezelfde
  // afstand in dezelfde tijd afleggen -> oogt sneller. Simpelweg de duur
  // verdubbelen halveert de waargenomen snelheid, ongeacht hoeveel logo's
  // er nu of later in staan.
  var track = document.createElement('div');
  track.style.cssText = 'display:flex; align-items:center; width:max-content; animation:logoScroll 100s linear infinite;';

  // 4 kopieën: de -50%-loop verschuift 2 kopieën -> die vullen altijd de
  // viewport-breedte, dus geen leeg gat + logo's die "ineens" verschijnen.
  [images, images, images, images].forEach(function (set) {
    set.forEach(function (img) {
      var div = document.createElement('div');
      div.style.cssText = 'padding: 0 3rem; flex-shrink:0;';
      div.innerHTML = '<img src="' + img.src + '" alt="' + img.alt + '" style="height:32px; opacity:0.6; filter:grayscale(100%); transition:all 0.3s;">';
      div.querySelector('img').addEventListener('mouseover', function () {
        this.style.opacity = '1';
        this.style.filter = 'grayscale(0%)';
      });
      div.querySelector('img').addEventListener('mouseout', function () {
        this.style.opacity = '0.6';
        this.style.filter = 'grayscale(100%)';
      });
      track.appendChild(div);
    });
  });

  // Wrapper transparant — section bg (#F7F5F2) komt door de CSS op .home.productslider.
  // opacity 0 + transition: subtiele fade i.p.v. een abrupte DOM-swap wanneer
  // de native carousel wordt vervangen door deze continue-scroll-band.
  // Klasse (i.p.v. alleen inline styles) zodat de edge-fade-pseudo-elementen
  // (CSS sectie 12) 'm kunnen targeten. De wrapper zelf is nu ingekaderd op
  // de sitebrede content-breedte (via --rg-logo-fade-inset, CSS sectie 12)
  // i.p.v. full-bleed -- eerste versie liet de track edge-to-edge scrollen
  // met alleen een fade-overlay erboven, waardoor logo's tussen de
  // viewport-rand en de content-grens gewoon haarscherp zichtbaar bleven.
  // Nu clipt overflow:hidden de track al op de smallere breedte, dus de
  // slider oogt optisch net zo breed als de rest van de pagina-inhoud.
  var wrapper = document.createElement('div');
  wrapper.className = 'rg-logo-fade';
  wrapper.style.cssText = 'overflow:hidden; width:calc(100% - 2 * var(--rg-logo-fade-inset)); margin:0 auto; position:relative; padding: clamp(2rem,4vh,3.5rem) 0 clamp(1rem,2vh,1.25rem); opacity:0; transition:opacity .35s ease;';
  wrapper.appendChild(track);

  // Keyframe animatie inject
  var style = document.createElement('style');
  style.textContent = '@keyframes logoScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }';
  document.head.appendChild(style);

  carousel.style.display = 'none';
  carousel.parentNode.insertBefore(wrapper, carousel);

  // Dubbele rAF: zorgt dat de browser opacity:0 eerst schildert vóórdat de
  // transitie naar 1 start (anders wordt de transitie soms overgeslagen
  // omdat beide wijzigingen in dezelfde frame vallen).
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { wrapper.style.opacity = '1'; });
  });
});


/* ---- 2.2 Productslider — hele tegel klikbaar
 * Onderscheidt klik vs swipe via mousedown/click delta zodat sliden niet
 * per ongeluk navigatie triggert. */
document.addEventListener('DOMContentLoaded', function () {
  var sliderItems = document.querySelectorAll('.home-productslider .product-slider-item');
  sliderItems.forEach(function (item) {
    var link = item.querySelector('.product-image-link');
    if (!link) return;

    var href = link.getAttribute('href');
    item.style.cursor = 'pointer';
    var startX = 0;
    var startY = 0;

    item.addEventListener('mousedown', function (e) {
      startX = e.clientX;
      startY = e.clientY;
    });

    item.addEventListener('click', function (e) {
      var deltaX = Math.abs(e.clientX - startX);
      var deltaY = Math.abs(e.clientY - startY);
      if (deltaX > 5 || deltaY > 5) return;            // swipe, niet doorklikken
      if (e.target.closest('.product-wishlist')) return; // wishlist heeft eigen handler
      if (e.target.closest('.variant-thumbnail')) return; // variant-thumb idem
      window.location.href = href;
    });
  });
});


/* ---- 2.3 Productslider navigatie — VERWIJDERD
 * De custom .rg-slider-nav bottom-right knoppen (en de bijbehorende
 * transform-fallback) zijn eruit. De slider is nu boxed en navigatie loopt
 * terug via Shopware's eigen "controls"-instelling op het blok (admin zet
 * die aan) — knoppen zijn eigen (.base-slider-controls) gestyled in
 * rootedgoods.css (sectie 30, stap 5). loop:false (sectie 2.0 hierboven)
 * blijft gewoon staan, want dat voorkomt clone-artefacten ongeacht welke
 * nav actief is. */


/* =====================================================================
 * SECTIE 3 — PDP (product detail page)
 *
 * Scoped via body.is-ctl-product (Promidata/Shopware page-class).
 * Alle functies zijn idempotent (kunnen veilig 2x draaien) en muteren
 * géén containers die Promidata via XHR re-rendert.
 * ===================================================================== */

(function () {
  if (!document.body.classList.contains('is-ctl-product')) return;

  document.addEventListener('DOMContentLoaded', function () {
    openQuantityAccordionByDefault();
    keepConfiguratorStepsOpen();
    enhanceTierPriceTable();
    addGalleryZoomButton();
  });

  /* ---- 3.1 Productnaam: staat sinds 12 nov 2026 in CSS (sectie 15), niet meer in JS.
   * De h1 werd hier bij DOMContentLoaded naar de buy-col verplaatst, nadat de CSS
   * de oorspronkelijke kopregel al had verborgen. Het kopersblok sprong daardoor
   * 92 px omlaag (CLS 0,23). Nu zet een CSS-raster de titel vanaf de eerste weergave
   * rechtsboven. Zie docs/metingen/2026-11-12-pdp-traag/. */

  /* ---- 3.2 "Aantal" accordion standaard open
   * Promidata rendert collapsed; wij willen 'm direct zichtbaar zodat
   * klanten het minimum order quantity en de staffel-prijzen direct zien. */
  function openQuantityAccordionByDefault() {
    var qtyTitle = document.querySelector('#qty-title');
    var qtyWrapper = document.querySelector('#qty-wrapper');
    if (!qtyTitle || !qtyWrapper) return;
    qtyTitle.classList.remove('collapsed');
    qtyTitle.setAttribute('aria-expanded', 'true');
    qtyWrapper.classList.add('show');
  }

  /* ---- 3.2b Configurator-stappen open laten bij klik op "Volgende"
   * Standaard sluit Promidata de huidige stap zodra je op .btn-configurator-next
   * klikt, waardoor het overzicht (kleur + aantal) wegvalt. Wij willen ze
   * juist open laten zodat de gebruiker context houdt.
   *
   * Aanpak: capture-phase click handler die Promidata's click-logic blokkeert
   * (stopImmediatePropagation) en zelf alleen de VOLGENDE groep opent — zonder
   * de huidige te sluiten. Handmatig sluiten via titel-klik blijft werken. */
  function keepConfiguratorStepsOpen() {
    if (document.body.dataset.rgConfiguratorStepsGuard) return;
    document.body.dataset.rgConfiguratorStepsGuard = '1';
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-configurator-next');
      if (!btn) return;

      // Blokkeer Promidata's sluit-handler én default link-gedrag.
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();

      var currentGroup = btn.closest('.product-detail-configurator-group');
      if (!currentGroup) return;

      // Zoek de eerstvolgende configurator-group sibling.
      var nextGroup = currentGroup.nextElementSibling;
      while (nextGroup && !nextGroup.classList.contains('product-detail-configurator-group')) {
        nextGroup = nextGroup.nextElementSibling;
      }
      if (!nextGroup) return;

      var nextTitle = nextGroup.querySelector('.collapse-title');
      var nextContent = nextGroup.querySelector('.collapse-content');
      if (!nextTitle || !nextContent) return;

      nextTitle.classList.remove('collapsed');
      nextTitle.setAttribute('aria-expanded', 'true');
      nextContent.classList.add('show');

      // Scroll de net-geopende stap in beeld zodat gebruiker direct ziet wat'r staat.
      nextTitle.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, true);
  }

  /* ---- 3.3 Staffel-prijzen tabel (.product-block-prices-grid)
   * Twee enhancements:
   *   a) Hele rij klikbaar — niet alleen het quantity-getal (.qty-click)
   *      Belt window.changeOrderQuantity(qty) (door Promidata gedefinieerd).
   *   b) Besparing-cell wrappen in <span class="product-block-prices-savings">
   *      zodat we 'm als sage-groene pill kunnen stylen via CSS.
   *
   * Deze tabel wordt door Promidata NIET re-rendered op prijswijziging
   * (alleen de .highlight-row class wordt toegevoegd/verwijderd), dus
   * onze span-wrapper en handlers blijven intact. */
  function enhanceTierPriceTable() {
    var rows = document.querySelectorAll('.product-block-prices-row[data-qty]');
    rows.forEach(function (row) {
      // (a) Hele rij klikbaar
      if (!row.dataset.rgRowClickBound) {
        row.dataset.rgRowClickBound = '1';
        row.addEventListener('click', function (e) {
          // Skip als gebruiker direct op de qty-click span klikt
          // (heeft eigen Promidata handler die changeOrderQuantity aanroept)
          if (e.target.closest('.qty-click')) return;
          var qty = row.dataset.qty;
          if (qty && typeof window.changeOrderQuantity === 'function') {
            window.changeOrderQuantity(qty);
          }
        });
      }

      // (b) Besparing-tekst wrappen in pill-span
      var savingsCell = row.querySelector('th.text-end, td.text-end');
      if (savingsCell && !savingsCell.querySelector('.product-block-prices-savings')) {
        var text = savingsCell.textContent.trim();
        if (text.length > 0) {
          savingsCell.innerHTML = '<span class="product-block-prices-savings">' + text + '</span>';
        }
      }
    });
  }

  /* ---- 3.4 Gallery zoom-trigger button
   * Promidata's data-zoom-modal flow opent een zoom-modal bij klik op
   * de hoofdafbeelding. Wij voegen een zichtbare hint toe in de hoek
   * (loep-icoon) zodat dit gedrag duidelijk is. Button is alleen zichtbaar
   * op hover (CSS) en triggert image.click() op de actieve slide. */
  function addGalleryZoomButton() {
    var galleryCol = document.querySelector('.product-detail-media .gallery-slider-col');
    if (!galleryCol) return;
    if (galleryCol.querySelector('.gallery-zoom-trigger')) return; // skip duplicate

    var zoomBtn = document.createElement('button');
    zoomBtn.type = 'button';
    zoomBtn.className = 'gallery-zoom-trigger';
    zoomBtn.setAttribute('aria-label', 'Vergroot afbeelding');
    zoomBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>';

    zoomBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var activeImage = galleryCol.querySelector('.tns-slide-active .gallery-slider-image, .gallery-slider-image');
      if (activeImage) activeImage.click();
    });

    galleryCol.appendChild(zoomBtn);
  }
})();


/* Gedeeld door sectie 2.4 (hero-v2) en 1.6b (over-ons hero): onthul pas als
   webfonts geladen zijn (of na een 1.5s-vangnet-timeout), zodat de content
   niet nog een keer verspringt door een late font-swap. De twee secties
   verschillen verder te veel (ander gemeten element, ander aantal correctie-
   stappen, synchroon vs. DOMContentLoaded, wel/niet een resize-event
   terugsturen naar bouwRoute()) om verder samen te voegen tot 1 functie --
   dit stukje was wél letterlijk identiek op 2 plekken. */
function rgOnthulNaFonts(toon) {
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(toon);
    setTimeout(toon, 1500);
  } else {
    toon();
  }
}

/* ---- 2.4 Hero v2 — hoogte passend maken zodat de logo-slider net boven de
 * vouw eindigt (24px marge). Eigen scope; doet niets zonder .rg-hero-v2 op de
 * pagina.
 *
 * Gebruikt ResizeObserver op .logo-slider i.p.v. een eenmalige setTimeout-gok:
 * één vaste meting (bv. 400ms na load) kan de slider treffen VOORDAT die
 * script 2.1 'm heeft opgebouwd (of voordat webfonts/afbeeldingen de layout
 * laten settelen), waardoor fit() een verkeerde hoogte bakt -> een te grote
 * lege ruimte boven de slider die niet meer herstelt. ResizeObserver
 * herberekent automatisch zodra de slider daadwerkelijk van grootte
 * verandert, ongeacht wanneer dat gebeurt. */
(function () {
  var hero = document.querySelector('.rg-hero-v2');
  if (!hero) return;
  function fit() {
    if (window.innerWidth < 992) { hero.style.minHeight = ''; return; }
    // Alleen (her)berekenen boven aan de pagina: getBoundingClientRect() is
    // viewport-relatief, dus de formule hieronder gaat er impliciet van uit
    // dat hero+slider nog bovenaan staan. Op mobiel verbergt/toont de
    // adresbalk zich tijdens scrollen -> dat vuurt een 'resize' terwijl de
    // pagina NIET bovenaan staat, en dan bakt fit() een compleet verkeerde
    // (soms enorme) hoogte die blijft hangen tot de volgende geldige meting.
    // Dit was de "kapotte hero na heen-en-weer scrollen"-bug. Buiten deze
    // guard laten we de laatst bekende (goede) hoogte gewoon staan.
    if ((window.scrollY || document.documentElement.scrollTop) > 4) return;
    var slider = document.querySelector('.logo-slider');
    if (!slider) return;
    hero.style.minHeight = '0px';                                   // reset -> meet natuurlijke stand
    var delta = (window.innerHeight - 24) - slider.getBoundingClientRect().bottom;
    var h = hero.getBoundingClientRect().height;
    // Veiligheidsmarge: als fit() ooit draait op een tussentijdse/onvolledige
    // meting (bv. slider nog mid-render), voorkomt deze cap dat een absurde
    // uitkomst (honderden/duizenden px te veel) blijft hangen tot de volgende
    // resize. Bovengrens ruim boven een normale hero (1.4x viewport-hoogte).
    var minH = 440;
    var maxH = window.innerHeight * 1.4;
    hero.style.minHeight = Math.min(Math.max(h + delta, minH), maxH) + 'px';
  }
  // DOMContentLoaded i.p.v. window.load: die laatste wacht op ALLE
  // resources op de pagina (incl. hero- en productafbeeldingen verderop),
  // waardoor de hero eerst zichtbaar op zijn ongefitte hoogte staat en pas
  // ver daarna springt naar de juiste maat. De logo-slider (sectie 2.1)
  // bouwt zijn track al synchroon op DOMContentLoaded met een vaste
  // beeldhoogte (32px inline), dus die is dan al betrouwbaar meetbaar -- de
  // ResizeObserver blijft als vangnet staan voor eventuele latere afwijking.
  document.addEventListener('DOMContentLoaded', function () {
    fit();
    var slider = document.querySelector('.logo-slider');
    if (slider && window.ResizeObserver) {
      new ResizeObserver(fit).observe(slider);
    } else {
      setTimeout(fit, 400); // fallback zonder ResizeObserver-support
    }
  });
  window.addEventListener('resize', fit);
  // Bij terugnavigeren (browser Back) herstelt Chrome/Safari/Firefox de
  // pagina soms uit het bfcache: 'load' vuurt dan NIET opnieuw, dus fit()
  // draaide nooit voor de huidige weergave -> hero houdt de (mogelijk
  // verouderde) hoogte van vóór het wegnavigeren aan, wat als een grote
  // lege ruimte oogt. 'pageshow' met persisted=true vangt dat geval af.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) fit();
  });

  /* .rg-hero-v2__copy-wrap toonde vroeger pas op via .is-hero-klaar (CSS)
     -- verwijderd, kostte de H1 (LCP-element) 1,3s render delay (Lighthouse-
     gemeten) voor een font-swap-sprong die `font-display: optional`
     (sectie 1) al voorkomt op browserniveau. fit() draait hier nog wel
     opnieuw na fonts.ready, als goedkope correctiepas mocht de content-
     hoogte alsnog net iets afwijken -- kost niks aan zichtbaarheid, de
     hero staat allang gewoon te zien. */
  rgOnthulNaFonts(fit);
})();


/* ============================================================
   1.6 OVER ONS — "De Route van Rooted" (route + scroll-regie)
   ------------------------------------------------------------
   Doet niets buiten /over-ons: alles hangt aan .rg-route. GSAP +
   ScrollTrigger worden pas geladen als die sectie bestaat. Was ook Lenis
   (smooth scroll), verwijderd wegens performance: dat kaapt het scrollen
   van de VOLLE pagina en zet dat om in een JS-gestuurde animatielus die elk
   frame opnieuw rendert, i.p.v. het vrijwel gratis, hardware-versnelde
   native scrollen. Op een pagina met meer eromheen (theme-nav, overige
   CMS-blokken) telde dat continu mee. ScrollTrigger werkt prima op native
   scroll, dat is zijn standaardwerking.

   DE ROUTELIJN is EEN doorlopend pad over de volle hoogte van de
   track, at runtime opgebouwd uit de werkelijke posities van de
   stopmarkers (en opnieuw bij resize). Opbouw:

     spine  = startpunt + markerposities + tussenpunten per traject
     sample = vaste verticale stap van 6-14px langs die spine
     offset = drie gestapelde golven in x (traag/midden/fijn)
     fade   = offset naar 0 binnen 40px van een marker

   Twee harde regels maken lussen onmogelijk:
     1. y is STRIKT oplopend (elk punt minimaal +1px t.o.v. het vorige)
     2. alle variatie zit uitsluitend in x; y wordt nooit door ruis geraakt
   De bezier-controlepunten liggen bovendien altijd tussen de y van hun
   eindpunten, dus ook de curve zelf blijft monotoon in y. Een pad dat
   monotoon in y is kan zichzelf per definitie niet snijden.

   Bij prefers-reduced-motion wordt er niets geladen: de lijn wordt dan
   wel getekend, maar meteen volledig zichtbaar.
   ============================================================ */
(function () {
  var root = document.querySelector('.rg-route');
  if (!root) return;

  var track = root.querySelector('.rg-route__track');
  var svg   = root.querySelector('.rg-route__line');
  var base  = root.querySelector('.rg-route__line-base');
  var draw  = root.querySelector('.rg-route__line-draw');
  var mark  = root.querySelector('.rg-route__mark');
  if (!track || !svg || !base || !draw) return;

  /* ---------- kleine deterministische generator (vaste seed) ---------- */
  function rng(seed) {
    return function () {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }

  /* ---------- de route opbouwen ---------- */
  var routeStart = { x: 0, y: 0 }, routeEind = 0;
  /* Vooraf bemonsterde (lengte -> x/y)-tabel, gebruikt tijdens het scrollen
     i.p.v. draw.getPointAtLength() bij elk scroll-frame. Dat laatste bleek
     op deze lange, sterk bemonsterde route (honderden bezier-segmenten)
     merkbaar zwaar: elke scroll-tick een native SVG-geometrieopzoeking op
     een groot pad. De tabel wordt EENMALIG per bouwRoute()-aanroep gevuld
     (bij load/resize/beeld-load/font-ready, dus zelden), en tijdens het
     scrollen is het alleen nog een binaire zoektocht + lineaire interpolatie
     in platte JS -- orden van grootte goedkoper, met verwaarloosbaar
     verschil in nauwkeurigheid (400 samples over de hele route).*/
  var lengteTabel = [];
  /* zie de toelichting bij zetMerkteken/puntOpLengte verderop: het
     linkerrand-verschil tussen de schermbrede lijn-SVG en de sectie, nodig
     om het merkteken te positioneren. Wordt in bouwRoute() bijgewerkt (dus
     ook na een rebuild door resize/beeld-load), niet bij elke scroll-tick. */
  var svgRootVerschil = 0;
  /* de tekstblokken in SVG-coordinaten: hiermee zakt niet alleen de lijn maar
     ook het merkteken naar 30% zodra het achter tekst doorloopt */
  var tekstVlakken = [];

  function bouwRoute() {
    /* origin = de SVG-box (schermbreed), niet de track: alleen zo is er naast
       de contentkolom ruimte om tekst te ontwijken */
    var tr = svg.getBoundingClientRect();
    svgRootVerschil = tr.left - root.getBoundingClientRect().left;
    var breedte = tr.width, hoogte = root.offsetHeight;
    if (!breedte || !hoogte) return;

    var dots = [].slice.call(root.querySelectorAll('.rg-route__dot'))
                 .filter(function (d) { return d.getClientRects().length; });
    if (!dots.length) return;

    /* spine: startpunt boven de eerste stop + alle markermiddelpunten */
    var spine = [];
    var eerste = dots[0].getBoundingClientRect();
    /* De route begint gecentreerd en net boven de vouw: horizontaal in het
       midden van de sectie, verticaal op ~72% van de viewporthoogte (maar
       altijd onder de proloog en boven de eerste stop). */
    var eersteY = eerste.top - tr.top;
    var introEl = root.querySelector('.rg-route__intro');
    var introOnder = introEl ? (introEl.getBoundingClientRect().bottom - tr.top) : 0;
    /* 190px reserve i.p.v. 140: bij de huidige, veel kortere afstand tot
       stop 1 liet 140 (min RECHT) maar 20px over voor de zijwaartse bocht
       naar de dot -- een bijna haakse knik. Met 190px blijft er na de rechte
       aanloop genoeg ruimte om er een vloeiende "lichte kronkel" van te
       maken i.p.v. recht-dan-plotseling-opzij. */
    var startY = Math.min(eersteY - 190, Math.max(introOnder + 60, window.innerHeight * 0.72));
    /* centreren op de contentkolom, niet op de schermbrede SVG: dat is wat
       het oog als midden leest */
    var trackC = track.getBoundingClientRect();
    var startX = trackC.left + trackC.width / 2 - tr.left;
    spine.push({ x: startX, y: Math.max(0, startY), marker: false });
    /* Rechte aanloop: twee punten met dezelfde x geven in de monotone
       interpolatie hellling 0 (zie hell[j]===0 hieronder), dus vertrekt de
       route kaarsrecht naar beneden in plaats van meteen onder een hoek weg
       te schieten. Het merkteken staat daardoor recht onder het pijltje van
       de scroll-hint voordat de reis zijwaarts begint. */
    /* was 120: bij de kortere hero-tot-stop-1-afstand van nu liet dat te
       weinig ruimte over voor de bocht erna. 40px is genoeg om het merkteken
       nog kaarsrecht te laten starten, zonder de rest van de route (die
       richting stop 1 moet buigen) klem te zetten. */
    var RECHT = 40;
    spine.push({ x: startX, y: Math.max(0, startY) + RECHT, marker: false });

    dots.forEach(function (d) {
      var r = d.getBoundingClientRect();
      /* x uit de BEDOELDE kant van de stop, niet uit de gemeten dot-positie:
         de dots worden zelf op de route gelegd, dus meten zou een
         terugkoppeling geven waarbij de route zijn eigen vorige vorm volgt. */
      var stop = d.parentElement;
      var deel = stop.classList.contains('rg-route__stop--right') ? 0.66
               : stop.classList.contains('rg-route__stop--wide')  ? 0.50
               : 0.34;
      var kolom = track.getBoundingClientRect();
      spine.push({
        x: kolom.left - tr.left + kolom.width * deel,
        y: r.top + r.height / 2 - tr.top,
        marker: true
      });
    });

    /* De reis eindigt niet bij stop 4 maar loopt door naar het team: daar
       komt het merkteken aan bij de mensen achter de route. */
    var slot = root.querySelector('.rg-route__collage-main') || root.querySelector('.rg-route__team');
    if (slot) {
      var sr = slot.getBoundingClientRect();
      spine.push({ x: sr.left + sr.width / 2 - tr.left,
                   y: sr.top + sr.height * 0.42 - tr.top, marker: false });
    }

    /* tussenpunten per traject: sturen de zijwaartse sweep, met een vaste seed */
    var r1 = rng(20250812);
    var vol = [spine[0]];
    for (var i = 1; i < spine.length; i++) {
      var a = spine[i - 1], b = spine[i], dy = b.y - a.y;
      if (dy > 320) {
        var n = dy > 700 ? 2 : 1;
        for (var k = 1; k <= n; k++) {
          var t = k / (n + 1);
          var zij = (r1() - 0.5) * Math.min(breedte * 0.17, 190);
          vol.push({ x: a.x + (b.x - a.x) * t + zij, y: a.y + dy * t, marker: false });
        }
      }
      vol.push(b);
    }


    /* GEEN tekstontwijking. Elke vorm van ontwijken dwingt de lijn tot
       bewegingen die niets met de route te maken hebben; op een echte kaart
       loopt een grens ook gewoon door een label heen. In plaats daarvan zakt
       de lijn achter tekstblokken naar 30% via een mask (zie hieronder). */

    /* x als functie van y, monotoon geinterpoleerd (Fritsch-Carlson):
       voorkomt doorschieten, dus geen slingers buiten de spine om */
    var ys = vol.map(function (p) { return p.y; });
    var xs = vol.map(function (p) { return p.x; });
    var hell = [], m = [];
    for (var j = 0; j < ys.length - 1; j++) hell.push((xs[j + 1] - xs[j]) / Math.max(1, ys[j + 1] - ys[j]));
    m.push(hell[0]);
    for (var j2 = 1; j2 < hell.length; j2++) {
      m.push(hell[j2 - 1] * hell[j2] <= 0 ? 0 : (hell[j2 - 1] + hell[j2]) / 2);
    }
    m.push(hell[hell.length - 1]);
    for (var j3 = 0; j3 < hell.length; j3++) {
      if (hell[j3] === 0) { m[j3] = 0; m[j3 + 1] = 0; continue; }
      var a1 = m[j3] / hell[j3], b1 = m[j3 + 1] / hell[j3], sq = a1 * a1 + b1 * b1;
      if (sq > 9) { var tau = 3 / Math.sqrt(sq); m[j3] = tau * a1 * hell[j3]; m[j3 + 1] = tau * b1 * hell[j3]; }
    }
    function xBijY(y) {
      var k2 = 0;
      while (k2 < ys.length - 2 && y > ys[k2 + 1]) k2++;
      var h = Math.max(1, ys[k2 + 1] - ys[k2]), t = (y - ys[k2]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * xs[k2] + (t3 - 2 * t2 + t) * h * m[k2] +
             (-2 * t3 + 3 * t2) * xs[k2 + 1] + (t3 - t2) * h * m[k2 + 1];
    }

    /* bemonsteren met een vaste verticale stap; y dus altijd oplopend */
    var r2 = rng(777001), yStart = vol[0].y, yEind = vol[vol.length - 1].y;
    var punten = [], y = yStart;
    while (y < yEind) {
      punten.push(y);
      y += 6 + r2() * 8;              /* 6-14px */
    }
    punten.push(yEind);

    /* drie gestapelde golven in x; irrationele verhoudingen zodat er geen
       patroon ontstaat (pure ruis per punt zou rafelig worden) */
    /* ---- Ruis: value-noise met ONREGELMATIGE knooppunten ----
       Gestapelde sinussen zijn periodiek; daardoor kreeg elk traject dezelfde
       boog van nummer naar nummer. Hier liggen de knooppunten op willekeurige
       afstanden (180-620px) met willekeurige amplitudes, en af en toe een
       uitschieter. Zo varieert zowel de grootte van een bocht als de ruimte
       ertussen, precies wat een echte route doet. */
    function maakRuis(seed, vanY, totY, minStap, maxStap, kansGroot) {
      var r = rng(seed), knopen = [{ y: vanY, v: 0 }], y = vanY;
      while (y < totY) {
        y += minStap + r() * (maxStap - minStap);
        var v = (r() * 2 - 1);
        v *= (r() < kansGroot ? 1 : 0.35);      /* meestal klein, soms fors */
        knopen.push({ y: y, v: v });
      }
      knopen.push({ y: totY + 1, v: 0 });
      return function (yy) {
        var lo = 0, hi = knopen.length - 1;
        if (yy <= knopen[0].y) return knopen[0].v;
        if (yy >= knopen[hi].y) return knopen[hi].v;
        while (hi - lo > 1) { var m = (lo + hi) >> 1; if (knopen[m].y < yy) lo = m; else hi = m; }
        var t = (yy - knopen[lo].y) / Math.max(1, knopen[hi].y - knopen[lo].y);
        t = t * t * (3 - 2 * t);                /* smoothstep: geen doorschot */
        return knopen[lo].v + (knopen[hi].v - knopen[lo].v) * t;
      };
    }

    var yVan = vol[0].y, yTot = vol[vol.length - 1].y;
    var ruisBreed = maakRuis(8814, yVan, yTot, 210, 540, 0.38);   /* grote zwenken */
    var ruisMid   = maakRuis(2277, yVan, yTot,  85, 205, 0.30);   /* tussenbochten */
    var ruisFijn  = maakRuis(9051, yVan, yTot,  30,  78, 0.24);   /* lichte oneffenheid */

    function offset(yy) {
      /* aan het begin naar 0: de route start exact in het midden */
      var inloop = Math.min(1, Math.max(0, (yy - yVan - RECHT) / 300));
      inloop = inloop * inloop * (3 - 2 * inloop);
      return (ruisBreed(yy) * 239 + ruisMid(yy) * 94 + ruisFijn(yy) * 14) * inloop;
    }

    var pts = punten.map(function (yy) {
      /* binnen het doek houden nu de uitstappen fors zijn */
      var xx = xBijY(yy) + offset(yy);
      return { x: Math.max(40, Math.min(breedte - 40, xx)), y: yy };
    });

    /* De omweg zit nu in de spine (zie boven), dus geen harde per-punt
       correctie meer: die gaf haakse hoeken. */

    /* controle: y moet strikt oplopen, anders klopt de generator niet */
    for (var c = 1; c < pts.length; c++) {
      if (pts[c].y <= pts[c - 1].y) {
        console.warn('[rg-route] y niet strikt oplopend bij index', c);
        pts[c].y = pts[c - 1].y + 1;
      }
    }

    routeStart = { x: pts[0].x, y: pts[0].y };
    routeEind = pts[pts.length - 1].y;
    /* de scroll-cue (.rg-route__hint) hing hier voorheen via JS boven het
       startpunt van de route -- nu een vast, links uitgelijnd onderdeel van
       het intro-blok (CSS, sectie 46.4), losgekoppeld van de route/het
       merkteken. */

    svg.setAttribute('viewBox', '0 0 ' + breedte + ' ' + hoogte);
    svg.setAttribute('width', breedte);
    svg.setAttribute('height', hoogte);

    var d2 = padVan(pts);
    base.setAttribute('d', d2);
    draw.setAttribute('d', d2);

    /* opzoektabel vullen -- eenmalig hier, niet per scroll-frame (zie de
       toelichting bij de deklaratie van lengteTabel) */
    (function () {
      var totaal = draw.getTotalLength();
      var STAPPEN = 400;
      var tabel = [];
      for (var i = 0; i <= STAPPEN; i++) {
        var len = totaal * i / STAPPEN;
        var p = draw.getPointAtLength(len);
        tabel.push({ len: len, x: p.x, y: p.y });
      }
      lengteTabel = tabel;
    })();

    /* De nummers volgen de route, niet andersom: zoek per dot de x waar het
       pad zijn hoogte kruist en zet hem daar neer. Zo ligt elk nummer exact
       op de lijn en hoeft de route geen omweg te maken. */
    function routeXbijY(yy) {
      var lo = 0, hi = pts.length - 1;
      if (yy <= pts[0].y) return pts[0].x;
      if (yy >= pts[hi].y) return pts[hi].x;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (pts[mid].y < yy) lo = mid; else hi = mid; }
      var t = (yy - pts[lo].y) / Math.max(1, pts[hi].y - pts[lo].y);
      return pts[lo].x + (pts[hi].x - pts[lo].x) * t;
    }
    dots.forEach(function (d) {
      var dr = d.getBoundingClientRect();
      var stop = d.parentElement.getBoundingClientRect();
      var midY = dr.top + dr.height / 2 - tr.top;
      var x = routeXbijY(midY);
      d.style.left = (x + tr.left - stop.left) + 'px';
    });

    /* Mask: achter tekst zakt de lijn naar 30%. De vorm verandert niet,
       alleen de zichtbaarheid. De vlakken komen NIET uit de containerbox:
       die is zo breed als de kolom terwijl de regels korter zijn, waardoor de
       lijn ook naast de tekst al vervaagde. Per tekstelement wordt daarom het
       werkelijke regelbereik gemeten (Range.getClientRects, samengevoegd tot
       een strak kader). Dezelfde vlakken bepalen de zichtbaarheid van het
       merkteken, zodat lijn en reiziger altijd samen vervagen.

       BOUWROUTE DRAAIT OOK OPNIEUW NA ST.refresh() EN NA HET LADEN VAN
       BEELDEN -- op dat moment heeft de onthul-animatie de tekst al een
       tijdelijke transform gegeven (y:40 scale:.97, de verborgen staat vlak
       voor hij in beeld reveal't). getBoundingClientRect/getClientRects
       tellen die transform mee, dus zonder correctie werd het maskervlak
       ~40px verschoven van de echte, onthulde tekstpositie gemeten -- de
       lijn faadde dan naast de tekst i.p.v. erachter (of juist niet als hij
       er wel achter zat). zonderTransform meet daarom altijd de originele,
       niet-getransformeerde layoutpositie. */
    /* Batched i.p.v. per element schrijven-lezen-terugschrijven: dat laatste
       forceert bij ELK element een synchrone reflow ("layout thrashing"),
       tientallen keren per rebuild. Hier eerst ALLE transforms in één klap
       uit (fase 1), dan ALLE metingen (fase 2, geen enkele write ertussen dus
       geen extra reflow), dan ALLE transforms in één klap terug (fase 3). */
    var teMeten = [].slice.call(root.querySelectorAll(
      '.rg-route__panel, .rg-route__logo, .rg-route__root-icon, ' +
      '.rg-route__body h2, .rg-route__body h3, .rg-route__body p, ' +
      '.rg-route__roots h3, .rg-route__roots p, ' +
      '.rg-route__team-title, .rg-route__team-copy > p'
    )).filter(function (el) {
      return !el.closest('.rg-route__panel') || el.classList.contains('rg-route__panel');
    });
    /* .rg-route__root-icon krijgt zelf NOOIT een onthul-transform (alleen
       zijn voorouder .rg-route__roots, als geheel container, staat in die
       lijst) -- zonderTransform op het icoon zelf was dus een no-op en de
       vervormde positie van de voorouder telde nog gewoon mee. Die voorouder
       moet daarom ook meedoen in de neutralisatie, ook al heeft hij zelf
       geen eigen maskervlak nodig. */
    var rootsEl = root.querySelector('.rg-route__roots');
    if (rootsEl && teMeten.indexOf(rootsEl) === -1) teMeten.push(rootsEl);

    var vorigeTransforms = teMeten.map(function (el) { return el.style.transform; });
    teMeten.forEach(function (el) { el.style.transform = 'none'; });   /* fase 1: alle writes */

    tekstVlakken = [];
    var bereik = document.createRange();

    /* fase 2: alle metingen, geen writes ertussen */
    teMeten.forEach(function (el) {
      /* .rg-route__roots staat alleen in de lijst om zijn transform
         (van onthul) te neutraliseren zodat zijn kind .rg-route__root-icon
         correct gemeten wordt -- de container zelf heeft geen eigen
         maskervlak nodig */
      if (el === rootsEl) return;
      /* gevulde-grond-elementen: een volledig rechthoekig vlak, geen
         regelbereik. Het groene paneel (tekst tussen de regels ook bedekt),
         het thuiskomst-logo (de reiziger lost hier letterlijk in op, moet
         dus nooit zichtbaar overlappen) EN de root-iconen bij stop 3 -- die
         zijn zelf ook het beeldmerk, dus zonder dit vlak kon het reizende
         merkteken er ongemaskeerd overheen lopen en leek het even te
         "verdubbelen". */
      if (el.matches('.rg-route__panel, .rg-route__logo, .rg-route__root-icon')) {
        var b = el.getBoundingClientRect();
        tekstVlakken.push({ x1: b.left - tr.left - 10, y1: b.top - tr.top - 10,
                            x2: b.right - tr.left + 10, y2: b.bottom - tr.top + 10 });
        return;
      }
      /* tekstregels: elk element krijgt zijn eigen, strakke regelkaders */
      bereik.selectNodeContents(el);
      var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      [].slice.call(bereik.getClientRects()).forEach(function (rr) {
        if (rr.width < 4 || rr.height < 4) return;   /* lege regels overslaan */
        if (rr.left < x1) x1 = rr.left;
        if (rr.top < y1) y1 = rr.top;
        if (rr.right > x2) x2 = rr.right;
        if (rr.bottom > y2) y2 = rr.bottom;
      });
      if (x1 === Infinity) return;
      tekstVlakken.push({ x1: x1 - tr.left - 13, y1: y1 - tr.top - 9,
                          x2: x2 - tr.left + 13, y2: y2 - tr.top + 9 });
    });

    teMeten.forEach(function (el, i) { el.style.transform = vorigeTransforms[i]; });  /* fase 3 */

    /* GEEN SVG-mask meer op de lijn (28 aug, permanent): een gemaskeerd pad
       waarvan de stroke-dashoffset elke scroll-frame verandert bleek op
       mobiel (bevestigd op meerdere telefoons, incl. iPhone) de daadwerkelijke
       oorzaak van schokkerig scrollen -- niet de dashoffset-animatie op
       zich (die liep in een geïsoleerde test, zonder mask, wel soepel).
       tekstVlakken blijft wel bestaan: die voedt ook het losstaande
       merkteken-vervaag-effect (zetMerkteken hieronder), dat een gewone
       opacity-tween is en niet betrokken was bij het schokkerige gedrag. */
  }

  /* bezier met controlepunten die altijd TUSSEN de y van hun eindpunten
     liggen -> de curve blijft monotoon in y, dus lusvrij */
  function padVan(pts) {
    var f = function (v) { return Math.round(v * 10) / 10; };
    var d = 'M' + f(pts[0].x) + ',' + f(pts[0].y);
    for (var i = 1; i < pts.length; i++) {
      var p0 = pts[i - 1], p1 = pts[i];
      var vorige = pts[i - 2] || p0, volgende = pts[i + 1] || p1;
      var h = p1.y - p0.y;
      var m0 = (p1.x - vorige.x) / Math.max(1, p1.y - vorige.y);
      var m1 = (volgende.x - p0.x) / Math.max(1, volgende.y - p0.y);
      /* Controlepunten in x klemmen tussen de twee eindpunten: zonder dit
         schiet de curve zijwaarts door en bolt hij alsnog een tekstblok in
         (gemeten: tot 50px voorbij het ontweken punt). Dit maakt de curve
         ook monotoon in x tussen twee punten, precies zoals bedoeld. */
      var lo = Math.min(p0.x, p1.x), hi = Math.max(p0.x, p1.x);
      var c1 = Math.max(lo, Math.min(hi, p0.x + m0 * h / 3));
      var c2 = Math.max(lo, Math.min(hi, p1.x - m1 * h / 3));
      d += 'C' + f(c1) + ',' + f(p0.y + h / 3) +
           ' ' + f(c2) + ',' + f(p1.y - h / 3) +
           ' ' + f(p1.x) + ',' + f(p1.y);
    }
    return d;
  }

  bouwRoute();
  /* gedebouncet: resize-events kunnen tijdens het slepen aan een vensterrand
     tientallen keren per seconde vuren, en bouwRoute() is een dure operatie
     (spine + honderden samples + tekstmeting + opzoektabel). Zonder debounce
     zou elke tick een volledige rebuild triggeren; nu pas 150ms na de
     laatste resize, als het slepen klaar is. */
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(bouwRoute, 150);
  });

  /* ---------- animatie ---------- */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    /* lijn+merkteken staan al goed (bouwRoute() hierboven) -- meteen tonen,
       er komt toch geen scroll-animatie overheen */
    root.classList.add('is-klaar');
    return;
  }
  if (!('requestAnimationFrame' in window)) { root.classList.add('is-klaar'); return; }

  var CDN = 'https://cdn.jsdelivr.net/';
  /* PERF: beide scripts meteen toevoegen (async=false bewaart de
     uitvoervolgorde) i.p.v. via een reduce-keten waarbij ScrollTrigger pas
     ging laden ná gsap's onload -- dat maakte er twee sequentiële
     netwerk-round-trips van i.p.v. één parallelle, met name merkbaar op
     mobiele verbindingen met hogere latency. */
  var gsapScripts = [
    CDN + 'npm/gsap@3.13.0/dist/gsap.min.js',
    CDN + 'npm/gsap@3.13.0/dist/ScrollTrigger.min.js'
  ];
  var gsapGeladen = 0, gsapFout = false;
  gsapScripts.forEach(function (src) {
    var sc = document.createElement('script');
    sc.src = src; sc.async = false;
    sc.onload = function () {
      if (gsapFout) return;
      if (++gsapGeladen === gsapScripts.length) start();
    };
    sc.onerror = function () {
      if (gsapFout) return;
      gsapFout = true;
      /* GSAP kon niet laden -- lijn/merkteken alsnog tonen (statisch, zonder
         scroll-animatie) i.p.v. ze voorgoed onzichtbaar te laten */
      root.classList.add('is-klaar');
    };
    document.head.appendChild(sc);
  });

  function start() {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) return;
    gsap.registerPlugin(ST);

    var L = draw.getTotalLength();
    gsap.set(draw, { strokeDasharray: L, strokeDashoffset: L });
    var laatsteP = -1;   // zie PERF-comment bij onUpdate

    ST.create({
      /* de sectie als trigger, niet de track: routeStart/routeEind staan in
         sectiecoordinaten sinds de lijn op sectieniveau hangt. Met de track
         als anker begon alles ~390px (de proloog) te laat. */
      trigger: root,
      /* exact van het startpunt van de route tot het laatste marker-punt:
         zo staat er bij het landen niets getekend en komt de lijn precies
         bij stop 4 aan (eerder liep hij achter en verdween hij uit beeld) */
      /* Startpunt staat op ~72vh; op 46% moest je eerst 260px scrollen voordat
         er iets gebeurde, en zolang bleef het merkteken stilstaan en uit beeld
         lopen. Op 68% begint de lijn vrijwel meteen mee te lopen. */
      start: function () { return 'top+=' + routeStart.y + ' 68%'; },
      end: function () { return 'top+=' + routeEind + ' 58%'; },
      scrub: 0.8,
      invalidateOnRefresh: true,
      /* PERF: strokeDashoffset triggert een repaint van de hele path (geen
         compositor-only property zoals transform) -- op mobiel gemeten
         ~20-23ms per frame tijdens scrubben, boven het 16.7ms-budget voor
         60fps. Touch-scroll vuurt veel scroll-events met verwaarloosbare
         delta; een submicroscopische verandering (< 0.05% van de padlengte)
         negeren scheelt een deel van die onnodige repaints zonder dat de
         animatie zichtbaar minder vloeiend wordt. */
      onUpdate: function (self) {
        var p = self.progress;
        if (Math.abs(p - laatsteP) > 0.0005) {
          laatsteP = p;
          gsap.set(draw, { strokeDashoffset: L * (1 - p) });
        }
        zetMerkteken(p);
      },
      onRefresh: function () {
        L = draw.getTotalLength();
        gsap.set(draw, { strokeDasharray: L });
      }
    });

    /* binaire zoektocht + lineaire interpolatie in lengteTabel, i.p.v.
       draw.getPointAtLength() -- zie de toelichting bij lengteTabel */
    function puntOpLengte(len) {
      var tabel = lengteTabel;
      var lo = 0, hi = tabel.length - 1;
      if (!hi) return { x: 0, y: 0 };
      if (len <= tabel[0].len) return tabel[0];
      if (len >= tabel[hi].len) return tabel[hi];
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (tabel[m].len < len) lo = m; else hi = m; }
      var a = tabel[lo], b = tabel[hi];
      var t = (len - a.len) / Math.max(1, b.len - a.len);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }

    function zetMerkteken(p) {
      if (!mark) return;
      var afstand = L * Math.min(1, p + 12 / Math.max(1, L));
      var punt = puntOpLengte(afstand);
      gsap.set(mark, {
        x: punt.x + svgRootVerschil, y: punt.y, xPercent: -50, yPercent: -50,
        /* rotatie vanaf het startpunt, zodat het merkteken bovenaan
           kaarsrecht staat en pas gaat rollen als de reis begint */
        rotation: Math.max(0, afstand - 12) * 0.9
      });
      /* achter tekst zakt het merkteken mee naar 30%, net als de lijn: de
         reiziger verdwijnt onder het verhaal door in plaats van eroverheen.
         De check test een enkel punt, maar het merkteken zelf is 38px breed
         -- zonder buffer kon de rand van het icoon nog zichtbaar over tekst
         hangen (of eraf) terwijl het middelpunt net wel/niet in het vlak
         viel. MERK_MARGE compenseert dat met de halve iconmaat plus wat
         speling. */
      var MERK_MARGE = 22;
      var achter = tekstVlakken.some(function (v) {
        return punt.x > v.x1 - MERK_MARGE && punt.x < v.x2 + MERK_MARGE &&
               punt.y > v.y1 - MERK_MARGE && punt.y < v.y2 + MERK_MARGE;
      });
      if (achter !== markVaag) {
        markVaag = achter;
        gsap.to(mark, { opacity: achter ? 0.3 : 1, duration: 0.25, ease: 'power2.out' });
      }
    }
    var markVaag = false;
    if (mark) gsap.set(mark, { top: 0, left: 0 });
    zetMerkteken(0);
    /* pas nu tonen: de dash-array/-offset van de lijn en de positie van het
       merkteken staan beide vast, dus dit toont meteen de juiste staat i.p.v.
       een korte flits van de volledige lijn + een merkteken dat naar zijn
       plek springt */
    root.classList.add('is-klaar');

    /* dots lichten op zodra ze in beeld zijn */
    gsap.utils.toArray('.rg-route__dot').forEach(function (dot) {
      ST.create({
        trigger: dot, start: 'top 78%',
        onEnter: function () { dot.classList.add('is-on'); },
        onLeaveBack: function () { dot.classList.remove('is-on'); }
      });
    });

    /* ---- Tekst en beeld komen in beeld ----
       Met ScrollTrigger.batch i.p.v. from-tweens: die laatste renderen hun
       beginstand meteen en botsen met de herberekening na het laden van de
       beelden (elementen bleven dan onzichtbaar of stonden er al). batch zet
       de beginstand hard en animeert pas bij binnenkomst. */
    function onthul(selector, opties) {
      var els = gsap.utils.toArray(selector).filter(function (e) { return e; });
      if (!els.length) return;
      gsap.set(els, { opacity: 0, y: opties.y, scale: opties.scale });
      ST.batch(els, {
        start: 'top 88%',
        onEnter: function (groep) {
          gsap.to(groep, {
            opacity: 1, y: 0, scale: 1,
            duration: opties.duur, ease: 'power3.out',
            stagger: opties.stagger, overwrite: true
          });
        }
      });
    }

    onthul('.rg-route__place, .rg-route__stop-title, .rg-route__stop p, ' +
           '.rg-route__roots, .rg-route__panel, .rg-route__team-title, ' +
           '.rg-route__team-copy > p, .rg-route__contact, .rg-route__logo, .rg-route__end-link',
           { y: 40, scale: .97, duur: .8, stagger: .07 });

    onthul('.rg-route__shot, .rg-route__collage-shot, .rg-route__collage-main',
           { y: 34, scale: .86, duur: .9, stagger: .08 });

    /* Losse parallax per sfeerbeeld (was 8 individuele scrub-ScrollTriggers,
       elk met eigen per-frame werk) verwijderd wegens performance. De
       onthul()-reveal hierboven laat elk beeld nog steeds mooi in beeld
       schuiven/schalen bij binnenkomst -- dat gebeurt eenmalig, niet
       continu tijdens het hele scrollen. */

    var hint = root.querySelector('.rg-route__hint');
    if (hint) gsap.to(hint, { opacity: 0, y: -10, ease: 'none',
      scrollTrigger: { trigger: hint, start: 'top 28%', end: 'top 2%', scrub: true } });

    ST.addEventListener('refresh', function () { bouwRoute(); });
    ST.refresh();

    /* Beelden veranderen de paginahoogte. Zonder deze herberekening staan de
       triggers op de (kortere) beginlayout en zijn ze al afgevuurd voordat je
       scrolt: dan is bij het landen al tekst en beeld zichtbaar.

       PERF: bouwRoute() (400x getPointAtLength voor de opzoektabel) niet
       hier direct aanroepen -- ST.refresh() hieronder triggert 'm toch al
       via de 'refresh'-listener (regel hierboven), dus een directe aanroep
       erbovenop bouwde de tabel twee keer per herberekening. Met 3
       onafhankelijke triggers (fonts, load, alle beelden) die vaak vlak na
       elkaar afgaan op mobiel liep dit snel op tot een merkbare hapering
       vlak na het laden, precies wanneer iemand meteen begint te scrollen. */
    function herbereken() {
      ST.refresh();
      /* het pad is nieuw: lengte opnieuw meten en merkteken terugzetten op de
         huidige voortgang, anders blijft het op zijn oude plek hangen */
      L = draw.getTotalLength();
      gsap.set(draw, { strokeDasharray: L });
      var t = ST.getAll().find(function (x) { return x.vars && x.vars.scrub; });
      var p = t ? t.progress : 0;
      gsap.set(draw, { strokeDashoffset: L * (1 - p) });
      zetMerkteken(p);
    }
    /* PERF: debounce zodat meerdere triggers die vlak na elkaar afgaan
       (fonts.ready, window load, laatste beeld klaar -- vaak binnen
       dezelfde tick op een snel netwerk) in één herbereken() landen i.p.v.
       elk apart de opzoektabel opnieuw te bouwen. */
    var herberekenGepland = false;
    function herberekenGedebounced() {
      if (herberekenGepland) return;
      herberekenGepland = true;
      requestAnimationFrame(function () { herberekenGepland = false; herbereken(); });
    }
    if (document.readyState === 'complete') herberekenGedebounced();
    else window.addEventListener('load', herberekenGedebounced);
    /* Playfair Display kan nog niet geladen zijn op het moment dat de
       maskervlakken gemeten worden -- de koppen renderen dan tijdelijk in
       de fallback-serif (Georgia), die andere letterbreedtes heeft. Zonder
       deze herberekening bleef het maskervlak op de smallere/bredere
       fallback-maat staan, ook nadat het echte lettertype was ingeladen. */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(herberekenGedebounced);
    var beelden = root.querySelectorAll('img');
    var klaar = 0;
    beelden.forEach(function (im) {
      if (im.complete) { klaar++; return; }
      im.addEventListener('load', function () { if (++klaar === beelden.length) herberekenGedebounced(); }, { once: true });
      im.addEventListener('error', function () { if (++klaar === beelden.length) herberekenGedebounced(); }, { once: true });
    });
  }
})();


/* ---- 2.5 PDP — Aantal-stepper (+/- knoppen)
 * Native markup is een kaal <input type="number"> zonder stepper-knoppen --
 * op een telefoon toont dat sowieso geen spinner-pijltjes (puur desktop),
 * dus was het gewoon een tekstveld. Winkelmandje/checkout hebben al een
 * nette +/- pil-stepper (rootedgoods.css secties 49.5/confirm) -- hier
 * dezelfde stijl, door het bestaande input-element (niet klonen) in een
 * kleine wrapper te zetten met twee knoppen ernaast. Klikken past .value
 * aan binnen min/max/step en dispatcht een change-event, zodat Promidata's
 * eigen prijsherberekening (staffeltabel/totaalprijs) gewoon blijft werken. */
document.addEventListener('DOMContentLoaded', function () {
  var input = document.querySelector('#product-order-quantity, .product-detail-quantity-select');
  if (!input || input.closest('.rg-qty-stepper')) return;

  var min = parseInt(input.min, 10) || 1;
  var max = parseInt(input.max, 10) || Infinity;
  var step = parseInt(input.step, 10) || 1;

  var wrap = document.createElement('div');
  wrap.className = 'rg-qty-stepper';

  var minus = document.createElement('button');
  minus.type = 'button';
  minus.className = 'rg-qty-stepper__btn rg-qty-stepper__btn--minus';
  minus.setAttribute('aria-label', 'Verminder aantal');
  minus.textContent = '−';

  var plus = document.createElement('button');
  plus.type = 'button';
  plus.className = 'rg-qty-stepper__btn rg-qty-stepper__btn--plus';
  plus.setAttribute('aria-label', 'Verhoog aantal');
  plus.textContent = '+';

  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(minus);
  wrap.appendChild(input);
  wrap.appendChild(plus);

  function zetWaarde(delta) {
    var huidig = parseInt(input.value, 10);
    if (isNaN(huidig)) huidig = min;
    var nieuw = Math.min(max, Math.max(min, huidig + delta));
    if (nieuw === huidig) return;
    input.value = nieuw;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  minus.addEventListener('click', function () { zetWaarde(-step); });
  plus.addEventListener('click', function () { zetWaarde(step); });
});


/* ---- 1.6b Over-ons hero — hoogte passend maken zodat het reismerkteken
 * (.rg-route__mark, dat net onder de scroll-cue verschijnt) met ~40px lucht
 * boven de vouw eindigt, zelfde patroon als de home-hero (sectie 2.4):
 * min-height dynamisch berekend i.p.v. een vaste vh-gok, die geen rekening
 * kan houden met de werkelijke header-hoogte. .rg-route__intro-copy (CSS)
 * centreert de kop/eyebrow/vraag verticaal in de ruimte die dat oplevert.
 *
 * SYNCHROON i.p.v. DOMContentLoaded: dat laatste gaf nog net genoeg vertraging
 * om de eerste (ongefitte) hoogte zichtbaar te laten verspringen naar de
 * gefitte hoogte. bouwRoute() hierboven draait ook al synchroon bij het
 * parsen (geen zichtbare flits), dus fit() volgt hetzelfde patroon: .rg-route
 * bestaat al (dit script staat na de HTML), dus er hoeft niet gewacht te
 * worden op DOMContentLoaded.
 *
 * Marge is 80px, niet 40: het merkteken zelf hangt 27-58px ONDER de
 * scroll-cue (afhankelijk van viewporthoogte, via .rg-route__track's eigen
 * padding-top-clamp) -- richten op enkel de cue liet het merkteken aan de
 * onderkant afgesneden. 80px geeft in alle gevallen nog child ~20-50px
 * lucht ONDER het merkteken zelf.
 *
 * bouwRoute() draait synchroon VOORDAT deze fit() draait, dus tegen
 * .rg-route__track's ONgefitte positie. Een synthetic 'resize'-event ná het
 * aanpassen van min-height hergebruikt de bestaande gedebouncete resize ->
 * bouwRoute()-listener (sectie 1.6) om de lijn opnieuw te bouwen tegen de
 * juiste, definitieve positie -- geen directe toegang tot bouwRoute nodig
 * (zit in die IIFE's eigen scope). Dat gebeurt via een 150ms-debounce, dus
 * NA de eerste paint -- onzichtbaar, want lijn/merkteken staan tot die
 * herbouw sowieso nog op opacity:0 (.rg-route.is-klaar, sectie 1.6). */
(function () {
  var root = document.querySelector('.rg-route');
  var intro = document.querySelector('.rg-route__intro');
  var hint = intro && intro.querySelector('.rg-route__hint');
  if (!root || !intro || !hint) return;
  function fit() {
    if (window.innerWidth < 992) { intro.style.minHeight = ''; return; }
    // Zelfde scroll-guard als sectie 2.4: getBoundingClientRect() is
    // viewport-relatief, dus alleen geldig zolang de hero nog bovenaan staat.
    if ((window.scrollY || document.documentElement.scrollTop) > 4) return;
    var vorige = intro.style.minHeight;
    var minH = 480;
    var maxH = window.innerHeight * 1.4;
    intro.style.minHeight = '0px';                                  // reset -> meet natuurlijke stand
    var poging = Math.min(Math.max(intro.getBoundingClientRect().height, minH), maxH);
    // .rg-route__intro-copy (flex:1) en .rg-route__hint (margin-top:auto)
    // verdelen de vrije ruimte niet voorspelbaar 1-op-1 -- converge daarom
    // met een paar correctiestappen i.p.v. één blinde berekening.
    for (var i = 0; i < 5; i++) {
      intro.style.minHeight = poging + 'px';
      var fout = (window.innerHeight - 80) - hint.getBoundingClientRect().bottom;
      if (Math.abs(fout) < 1) break;
      poging = Math.min(Math.max(poging + fout, minH), maxH);
    }
    var nieuwe = intro.style.minHeight;
    if (nieuwe !== vorige) window.dispatchEvent(new Event('resize'));
  }
  fit();
  if (window.ResizeObserver) {
    new ResizeObserver(fit).observe(hint);
  } else {
    setTimeout(fit, 400); // fallback zonder ResizeObserver-support
  }
  window.addEventListener('resize', fit);
  window.addEventListener('pageshow', function (e) { if (e.persisted) fit(); });

  /* Kop/eyebrow/vraag toonden vroeger pas op via .is-hero-klaar (CSS) --
     verwijderd, zelfde LCP-kostenpost als de hero-v2-gate (sectie 2.4).
     fit() draait hier nog wel opnieuw na fonts.ready als correctiepas;
     .rg-route__hint blijft er bewust buiten (zit al in een eigen GSAP-
     scroll-fade, sectie 1.6). */
  rgOnthulNaFonts(fit);
})();

/* =====================================================================
   WINKELMAND/CHECKOUT — prijsdetail-tabel inklapbaar
   ---------------------------------------------------------------------
   De regel-tabel (basisproduct + aantal/prijs/totaal) in de offcanvas-
   cart en de checkout-cart-recap stond altijd volledig open -- vrij
   dicht voor een quick-glance winkelmandje, terwijl .line-item-total-
   price-value er al een kort regeltotaal boven toont. Nu standaard dicht
   met een "Toon prijsdetails"-linkje. Draait op beide plekken (zelfde
   .line-item-markup). MutationObserver omdat Shopware de offcanvas-
   inhoud + de checkout-aside bij hoeveelheid-wijzigingen via AJAX
   herrendert -- nieuwe tabellen moeten dan opnieuw hun toggle krijgen.
   ===================================================================== */
(function () {
  function setupToggle(wrap) {
    if (wrap.dataset.rgToggled || !wrap.querySelector('table.custom-configurator-table')) return;
    wrap.dataset.rgToggled = '1';
    wrap.classList.add('rg-price-detail', 'rg-price-detail--collapsed');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rg-price-detail-toggle';
    btn.textContent = 'Toon prijsdetails';
    btn.addEventListener('click', function () {
      var collapsed = wrap.classList.toggle('rg-price-detail--collapsed');
      btn.textContent = collapsed ? 'Toon prijsdetails' : 'Verberg prijsdetails';
    });
    wrap.parentNode.insertBefore(btn, wrap);
  }
  /* INP-fix (28 aug): draaide voorheen bij ELKE DOM-mutatie in document.body
     een document-brede querySelectorAll, voor de volledige levensduur van
     ELKE pagina (nooit disconnect -- moet wel blijven leven voor latere
     AJAX-hoeveelheidswijzigingen). Nu: alleen de daadwerkelijk toegevoegde
     nodes per mutatie scannen, zelfde patroon als de productslider-observer
     hierboven (2.0). */
  function scanNode(root) {
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches('.line-item-details-characteristics')) setupToggle(root);
    if (root.querySelectorAll) {
      root.querySelectorAll('.line-item-details-characteristics').forEach(setupToggle);
    }
  }
  document.addEventListener('DOMContentLoaded', function () { scanNode(document.body); });
  if (window.MutationObserver) {
    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(scanNode);
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

/* =====================================================================
   PRODUCTSLIDER NAAR RASTER — thema-landingspagina's
   ---------------------------------------------------------------------
   Punt 15 van het verbeterplan. Op de kerstpagina kreeg de carrouselpijl
   90 van de 317 taps (28,4%), het meest aangeraakte element na de
   cookiebanner, terwijl de slider mobiel twee producten per scherm laat
   zien. Mensen zijn dus aan het werk om producten te zien. Een raster
   laat er zes zien zonder één tik.

   WAAROM DIT WERKT, EN WAAROM NIET ANDERSOM
   De thema-head laadt onze bundel op byte 6.403 en die van het thema op
   11.268, allebei met defer. Scripts met defer voeren uit in
   documentvolgorde, dus wij zijn gegarandeerd eerst. We halen
   data-product-slider weg VOORDAT het thema tiny-slider start, waarna de
   serverzijdige markup gewoon blijft staan: een stapel
   .product-slider-item in .product-slider-container, met kale CSS tot een
   raster te maken.

   Een al draaiende tiny-slider achteraf overrulen kan niet betrouwbaar:
   die zet inline width en transform op een eigen track en herberekent bij
   elke resize. Daar win je niet van met CSS.

   PRECISIE: alleen data-product-slider (1 per pagina, de grote slider).
   Elke productkaart heeft zelf een beeldgalerij op data-slider (9 per
   pagina); die laten we met rust.

   INERT ZONDER DE MARKER: draait alleen als er een .rg-page-hero--raster
   op de pagina staat. Dit bestand mag dus vooruit gepubliceerd worden; er
   verandert pas iets op de pagina waar Ward het nieuwe heroblok plakt.
   Dat is ook waarom de homepage-slider hier niets van merkt.
   ===================================================================== */
(function () {
  var marker = document.querySelector('.rg-page-hero--raster');
  if (!marker) return;

  /* Haak voor sectie 51 van de CSS. Op <html> en niet op <body>, zodat de
     regels al gelden voordat de rest van de pagina geverfd wordt. */
  document.documentElement.classList.add('rg-raster-pagina');

  var sliders = document.querySelectorAll('[data-product-slider]');
  if (!sliders.length) return;

  var href  = marker.getAttribute('data-rg-raster-href');
  var label = marker.getAttribute('data-rg-raster-label') || 'Bekijk alle producten';

  Array.prototype.forEach.call(sliders, function (slider) {
    /* Dit is de hele truc: zonder dit attribuut initialiseert het thema
       niets en blijft de markup staan zoals de server hem stuurde. */
    slider.removeAttribute('data-product-slider');
    slider.classList.add('rg-raster');
    /* has-nav stuurt in de thema-CSS ruimte voor pijlen die er nu niet
       komen; weg ermee zodat er geen lege marge overblijft. */
    slider.classList.remove('has-nav');

    /* De lege controls-houder die het thema serverzijdig meestuurt. */
    var controls = slider.querySelector('[data-product-slider-controls]');
    if (controls) controls.remove();

    /* De fade met de link. Alleen als er een doel is opgegeven, anders
       loopt het raster gewoon door -- liever geen link dan een dode.

       BEWUST GEEN btn-primary. kerstpagina-herzien.md zegt "Eén
       hoofdknop": twee gelijkwaardige knoppen, "bekijk alle producten"
       naast "vraag een offerte aan", laat mensen stilstaan. De
       offerteknop in de hero is de hoofdknop, deze is een rustige link.
       De opmaak staat in CSS-sectie 51.5. */
    if (!href) return;
    var meer = document.createElement('div');
    meer.className = 'rg-raster__meer';
    var knop = document.createElement('a');
    knop.className = 'rg-raster__knop';
    knop.setAttribute('href', href);
    knop.textContent = label;
    meer.appendChild(knop);
    slider.appendChild(meer);
    slider.classList.add('rg-raster--afgekapt');
  });
})();

/* =====================================================================
   PRODUCTBAND — thema-hero met een doorlopend schuivende band
   ---------------------------------------------------------------------
   Derde opzet voor de kerstpagina, 5 november 2026. Zie
   docs/thema-hero-plan-2026-11-05.md. Hoort bij CSS-sectie 53 en bij het
   blok blokken-def/thema-eindejaarsgeschenken-band.html.

   INERT ZONDER DE MARKER. Draait alleen als er een .rg-page-hero--band op
   de pagina staat. Dit bestand mag dus vooruit gepubliceerd worden; op de
   homepage, die dezelfde slidermarkup heeft, verandert niets.

   WAAROM DIT WERKT. De thema-head laadt onze bundel op byte 6.403 en die
   van het thema op 11.268, allebei met defer. Scripts met defer voeren uit
   in documentvolgorde, dus wij zijn gegarandeerd eerst. We halen
   data-product-slider weg VOORDAT het thema tiny-slider start; de
   serverzijdige markup blijft dan gewoon staan. Een al draaiende
   tiny-slider achteraf overrulen kan niet betrouwbaar. Gemeten en werkend
   op 5 november, op de testpagina.

   WAT HET DOET, OP VOLGORDE
   1. Zet .rg-band-pagina op <html> en --rg-vw (de breedte zonder
      scrollbalk) voor de full-bleed van de band.
   2. Haalt data-product-slider, has-nav en de lege controls-houder weg,
      en zet .rg-band op de slider.
   3. Gooit per tegel weg wat de band niet toont (wishlist, varianten,
      badges, knop, hr) VOORDAT er gekloond wordt, zodat het thema daar
      geen plugins op start.
   4. Kloont de tegels: één set vóór de originelen en genoeg sets erna om
      twee schermbreedtes plus één set te vullen. Klonen zijn aria-hidden
      en uit de tabvolgorde; hun verborgen inputs gaan eruit.
   5. Slepen met vinger of muis: zet alleen een CSS-variabele die de CSS
      als `translate` toepast, via één requestAnimationFrame per beweging.
      Nooit left, margin of scrollLeft. Een sleep van 6px of meer onderdrukt
      de klik die erop volgt, anders opent elke veeg een productpagina.
   6. Pauzeert buiten beeld (IntersectionObserver). Hover en focus pauzeren
      via CSS.
   7. Bij toetsenbordfocus op een tegel schuift de band die tegel in beeld,
      want een getransformeerde tegel scrollt de browser niet zelf in zicht.
   8. Maakt onder de band de scrollverwijzing uit data-rg-band-label.

   prefers-reduced-motion: reduce slaat 4, 5 en 7 over; de CSS maakt er dan
   een scrollbare rij van.
   ===================================================================== */
(function () {
  var marker = document.querySelector('.rg-page-hero--band');
  if (!marker) return;

  /* 0. De foto's op de juiste maat, VÓÓR de klasse hieronder en dus vóór de
     eerste layout. Gemeten: de klonen van kloonSet (stap 4) vragen hun
     tegelfoto in 800w aan, 3.242 kB voor negen tegels, ook als sizes op de
     originelen al klopt: cloneNode zet srcset op de kloon vóór sizes er is,
     en de browser kiest dan op de standaard "100vw". Daarom kiest deze stap
     zelf: uit de srcset van elke tegelfoto de kleinste kandidaat die de
     getoonde breedte bij maximaal 2x dichtheid dekt (160 px op een telefoon,
     232 px vanaf 576 px), zet die als src en haalt srcset en sizes weg. De
     klonen krijgen dan alleen een src mee. Telefoon 3x: 160 x 2 = 320, dus
     400w; scherm 1x: 232, dus 400w; scherm 2x: 464, dus 800w. Zonder
     herkenbare srcset blijft de tegel zoals Shopware hem zet. De algemene
     stap onderaan het bestand doet de rest van de producttegels. */
  (function () {
    var sl = document.querySelector('[data-product-slider]');
    if (!sl) return;
    var doel = (window.innerWidth <= 575 ? 160 : 232) * Math.min(window.devicePixelRatio || 1, 2);
    Array.prototype.forEach.call(sl.querySelectorAll('img[srcset]'), function (img) {
      if (img.complete && img.naturalWidth) return;
      var kand = img.getAttribute('srcset').split(',').map(function (deel) {
        var m = /^\s*(\S+)\s+(\d+)w\s*$/.exec(deel);
        return m ? { url: m[1], w: parseInt(m[2], 10) } : null;
      }).filter(Boolean).sort(function (a, b) { return a.w - b.w; });
      if (!kand.length) return;
      var kies = kand[kand.length - 1];
      for (var k = 0; k < kand.length; k++) { if (kand[k].w >= doel) { kies = kand[k]; break; } }
      img.src = kies.url;
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.dataset.rgSizes = 'ok';
    });
  })();

  var html = document.documentElement;
  html.classList.add('rg-band-pagina');

  /* 1. De schermbreedte zonder scrollbalk, voor de full-bleed in de CSS.
     clientWidth van <html> is precies dat. Eén keer nu en bij resize, via
     rAF zodat een reeks resize-events één schrijfactie wordt. */
  function zetVw() { html.style.setProperty('--rg-vw', html.clientWidth + 'px'); }
  zetVw();
  var vwRaf = 0;
  window.addEventListener('resize', function () {
    if (vwRaf) return;
    vwRaf = requestAnimationFrame(function () { vwRaf = 0; zetVw(); });
  });

  /* 2. De slider. Alleen data-product-slider (één per pagina, de grote
     slider); de beeldgalerijen per kaart hangen aan data-slider en die
     blijven met rust. Faal hard: geen slider is een fout in de opbouw van
     de pagina, niet iets om stil te laten gaan. */
  var slider = document.querySelector('[data-product-slider]');
  if (!slider) {
    console.warn('rg-band: hero .rg-page-hero--band gevonden, maar geen [data-product-slider] op de pagina. Staat het productslider-element onder de hero?');
    return;
  }
  var track = slider.querySelector('.product-slider-container');
  var items = track ? Array.prototype.filter.call(track.children, function (el) {
    return el.classList.contains('product-slider-item');
  }) : [];
  if (!track || !items.length) {
    console.warn('rg-band: slider gevonden, maar geen .product-slider-item erin. De band blijft uit.');
    return;
  }

  slider.removeAttribute('data-product-slider');
  slider.classList.remove('has-nav');
  slider.classList.add('rg-band');
  var controls = slider.querySelector('[data-product-slider-controls]');
  if (controls) controls.remove();

  var stil = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (stil) slider.classList.add('rg-band--stil');

  /* 3. Opschonen en de versprong-class per positie in de set. */
  var n = items.length;
  items.forEach(function (item, i) {
    Array.prototype.forEach.call(
      item.querySelectorAll('.product-wishlist, .variant-thumbnail, .product-action, .product-badges, hr'),
      function (el) { el.remove(); }
    );
    item.classList.add('rg-band__item', 'rg-band__y' + (i % 4 + 1));
    zetPrijsPerPersoon(item);
    /* De title-attributen (Shopware zet de productnaam drie keer per tegel
       als title) gaan eruit: de band schuift onder muis of vinger door, en
       dan verschijnt de tooltip op elk moment, in Wards schermafdruk van
       5 november dwars over de klantlogo's. De naam staat al op de tegel. */
    Array.prototype.forEach.call(item.querySelectorAll('[title]'), function (el) {
      el.removeAttribute('title');
    });
  });

  /* 3b. De prijs in de eenheid van de hero. Shopware zet "Van" als losse
     tekst in .product-price-wrapper en "€ 32,00" in .product-price; de hero
     erboven zegt "€ 25 tot € 70 per persoon". Dezelfde eenheid op 200 px
     afstand, dus: "€ 32 per persoon", en "€ 32,50 per persoon" als er
     centen zijn. Vóór het klonen, zodat de klonen het overnemen.
     Herkent de functie de prijs niet (ander formaat, andere valuta), dan
     blijft de tekst zoals Shopware hem zette en zegt de console het; een
     verkeerd herschreven prijs is erger dan een lelijke. */
  function zetPrijsPerPersoon(item) {
    var wrapper = item.querySelector('.product-price-wrapper');
    var prijs = item.querySelector('.product-price');
    if (!wrapper || !prijs) return;
    var ruw = prijs.textContent.replace(/ /g, ' ').trim();
    var m = /^€\s*(\d{1,4})(?:,(\d{2}))?$/.exec(ruw);
    if (!m) {
      console.warn('rg-band: prijs niet herkend, blijft zoals Shopware hem zet:', JSON.stringify(ruw));
      return;
    }
    Array.prototype.forEach.call(wrapper.childNodes, function (node) {
      if (node.nodeType === 3 && /^\s*Van\s*$/.test(node.textContent)) node.textContent = '';
    });
    prijs.textContent = '€ ' + m[1] + (m[2] && m[2] !== '00' ? ',' + m[2] : '') + ' per persoon';
  }
  slider.style.setProperty('--rg-band-n', String(n));

  /* 4. Klonen. Het aantal sets volgt uit de gemeten setbreedte en de
     breedte van het scherm (de grootste van venster en beeldscherm, zodat
     een venster dat later breder wordt getrokken meestal nog dekt). Nodig
     voor een lus zonder gat én voor sleepruimte: W >= 3 sets + 1 scherm. */
  function kloonSet() {
    var frag = document.createDocumentFragment();
    items.forEach(function (item) {
      var k = item.cloneNode(true);
      /* De kloon is geen origineel meer: .rg-band__item blijft zo de
         selector voor de negen echte tegels. (Tijdens het testen koos
         een query op .rg-band__item steeds een kloon, en de focus-logica
         hieronder slaat klonen terecht over.) */
      k.classList.remove('rg-band__item');
      k.classList.add('rg-band__kloon');
      k.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(k.querySelectorAll('input'), function (el) { el.remove(); });
      Array.prototype.forEach.call(k.querySelectorAll('a, button, [tabindex]'), function (el) {
        el.setAttribute('tabindex', '-1');
      });
      frag.appendChild(k);
    });
    return frag;
  }

  if (!stil) {
    /* Eén layout-lezing, nu, om de setbreedte te weten. De CSS van de
       band is al geladen (defer wacht op stylesheets), dus dit meet de
       echte tegelbreedte. */
    var eerste = items[0].getBoundingClientRect().width;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    var setBreedte = n * (eerste + gap);
    var scherm = Math.max(html.clientWidth, (window.screen && window.screen.width) || 0);
    var sets = setBreedte > 0 ? 3 + Math.ceil(scherm / setBreedte) : 4;
    track.insertBefore(kloonSet(), items[0]);
    for (var s = 2; s < sets; s++) track.appendChild(kloonSet());
  }

  /* 4b. Foto's zacht laten verschijnen. De tegels staan er meteen (de ruimte
     ligt vast), maar de foto's komen een voor een binnen en poppen dan in
     beeld, wit op wit. Elke foto die er nog niet is begint op opacity 0 en
     fadet in zodra hij geladen is. Alleen opacity, geen layout. Staat ook
     voor de klonen (zelfde bron, dus uit de cache). Achtervang: na 6 s
     komt alles in beeld, ook als een load- of error-gebeurtenis uitblijft
     (een lazy foto ver buiten beeld die niet start). Niet bij
     prefers-reduced-motion. */
  if (!stil) {
    var nogTeLaden = [];
    Array.prototype.forEach.call(slider.querySelectorAll('img'), function (img) {
      if (img.complete && img.naturalWidth) return;
      img.style.opacity = '0';
      var klaar = function () {
        img.style.transition = 'opacity 0.35s ease';
        img.style.opacity = '';
      };
      nogTeLaden.push(klaar);
      img.addEventListener('load', klaar, { once: true });
      img.addEventListener('error', klaar, { once: true });
    });
    if (nogTeLaden.length) {
      setTimeout(function () { nogTeLaden.forEach(function (f) { f(); }); }, 6000);
    }
  }

  /* 5. Slepen. */
  var drag = 0;
  function zetDrag(waarde) {
    drag = waarde;
    track.style.setProperty('--rg-band-drag', drag + 'px');
  }
  var grens = { min: 0, max: 0, set: 0 };
  function meetGrenzen() {
    /* Alleen bij het begin van een sleep en bij focus, nooit in een lus.
       offsetLeft/offsetWidth zijn ongevoelig voor transforms. */
    var set = items[0].offsetLeft - track.children[0].offsetLeft;
    var W = track.offsetWidth;
    var vw = slider.clientWidth;
    grens.set = set;
    grens.max = set;                         /* één set naar rechts, de voorgeplaatste klonen */
    grens.min = Math.min(0, 2 * set - W + vw);
  }
  function klem(x) { return Math.max(grens.min, Math.min(grens.max, x)); }

  if (!stil) {
    var actief = false, bewogen = false, startX = 0, startDrag = 0, pointerId = null, raf = 0, volgende = 0;
    var onderdrukKlik = false;

    slider.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      actief = true; bewogen = false;
      startX = e.clientX; startDrag = drag; pointerId = e.pointerId;
      meetGrenzen();
    });
    window.addEventListener('pointermove', function (e) {
      if (!actief || e.pointerId !== pointerId) return;
      var dx = e.clientX - startX;
      if (!bewogen) {
        if (Math.abs(dx) < 6) return;
        bewogen = true;
        slider.classList.add('is-dragging');
        try { slider.setPointerCapture(pointerId); } catch (err) { /* oud of weg: dan zonder capture */ }
      }
      volgende = klem(startDrag + dx);
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; zetDrag(volgende); });
    }, { passive: true });
    function los(e) {
      if (!actief || (e && e.pointerId !== pointerId)) return;
      actief = false;
      slider.classList.remove('is-dragging');
      if (bewogen) {
        /* De klik die op het loslaten volgt is geen klik maar het einde
           van een veeg. Eén keer onderdrukken, en de vlag na een tik
           weer weghalen voor het geval er geen klik komt. */
        onderdrukKlik = true;
        setTimeout(function () { onderdrukKlik = false; }, 0);
      }
    }
    window.addEventListener('pointerup', los);
    window.addEventListener('pointercancel', los);
    slider.addEventListener('click', function (e) {
      if (!onderdrukKlik) return;
      onderdrukKlik = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    slider.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* 6. Buiten beeld: stil. Scheelt compositorwerk op de rest van de
       pagina en daar leest 89,6% van de bezoekers op een telefoon. */
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        slider.classList.toggle('is-weg', !entries[0].isIntersecting);
      }, { rootMargin: '120px 0px' }).observe(slider);
    }

    /* 7. Toetsenbord: de gefocuste tegel in beeld schuiven. De animatie
       staat op dat moment al stil (focus-within in de CSS), dus de
       transform die we hier één keer lezen blijft gelden. */
    slider.addEventListener('focusin', function (e) {
      var item = e.target.closest ? e.target.closest('.product-slider-item') : null;
      if (!item || item.classList.contains('rg-band__kloon') || !window.DOMMatrixReadOnly) return;
      var a;
      try { a = -(new DOMMatrixReadOnly(getComputedStyle(track).transform).m41); } catch (err) { return; }
      meetGrenzen();
      var vw = slider.clientWidth;
      var links = track.offsetLeft + item.offsetLeft - a + drag;
      var rechts = links + item.offsetWidth;
      var nieuw = drag;
      if (links < 16) nieuw = drag + (16 - links);
      else if (rechts > vw - 16) nieuw = drag - (rechts - (vw - 16));
      nieuw = klem(nieuw);
      if (nieuw !== drag) zetDrag(nieuw);
    });
  }

  /* 8. De scrollverwijzing. Label uit het blok; doel de eerstvolgende
     CMS-sectie na die van de band, of data-rg-band-href als die er is.
     Geen label of geen doel: geen link. Liever geen link dan een dode. */
  var label = marker.getAttribute('data-rg-band-label');
  var href = marker.getAttribute('data-rg-band-href');
  var doel = null;
  if (label && !href) {
    var sectie = slider.closest ? slider.closest('.cms-section') : null;
    var kandidaat = sectie ? sectie.nextElementSibling : null;
    while (kandidaat && !kandidaat.classList.contains('cms-section')) kandidaat = kandidaat.nextElementSibling;
    if (kandidaat) {
      if (!kandidaat.id) kandidaat.id = 'rg-band-verder';
      kandidaat.classList.add('rg-band__doel');
      doel = kandidaat;
      href = '#' + kandidaat.id;
    }
  }
  if (label && href) {
    var meer = document.createElement('a');
    /* Scrolt hij naar een sectie op deze pagina, dan wijst de pijl omlaag;
       is het een gewone link (data-rg-band-href), dan naar rechts. Sinds
       5 november is het op de themapagina dat laatste: "Alle kerstpakketten"
       naar de categoriepagina. */
    meer.className = doel ? 'rg-band__meer' : 'rg-band__meer rg-band__meer--uit';
    meer.href = href;
    var tekst = document.createElement('span');
    tekst.textContent = label;
    meer.appendChild(tekst);
    meer.insertAdjacentHTML('beforeend', doel
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>');
    if (doel) {
      meer.addEventListener('click', function (e) {
        e.preventDefault();
        doel.scrollIntoView({ behavior: stil ? 'auto' : 'smooth', block: 'start' });
      });
    }
    slider.insertAdjacentElement('afterend', meer);
  }

  /* 8b. De feitenstrook. Staat verborgen in het heroblok
     (.rg-page-hero__strook, met `hidden`) zodat de copy in HTML blijft. Vanaf
     992 px gaat hij in zijn geheel onder de band, boven de link van stap 8,
     zoals sinds 5 november. Onder 992 px (89,6% van het verkeer) gaan de twee
     getallen naar de hero, als één regel direct onder de kop, en blijft alleen
     het derde feit onder de band: op een telefoon staat de band bij een eerste
     bezoek achter de cookiebalk, en dan is dit de enige plek waar de prijs en
     de afname in beeld zijn (gemeten 10 november, 375 x 667 en 390 x 844).
     De klantlogo's gaan op diezelfde breedtes van de hero naar onder de link:
     54 px minder hero, en de band begint daardoor boven de balk.
     Eén keer bij het laden, geen herberekening bij draaien van het scherm: een
     telefoon blijft onder 992 px, en een venster dat over die grens wordt
     gesleept is op deze pagina geen gebruikssituatie.
     Minder dan drie feiten (de andere themablokken hebben er één): niet
     splitsen, de strook staat dan heel onder de band.
     Zie docs/hero-mobiel-verbeterplan-2026-11-10.md. */
  var strook = marker.querySelector('.rg-page-hero__strook');
  var smal = !!(window.matchMedia && window.matchMedia('(max-width: 991px)').matches);
  if (strook) {
    var feiten = strook.querySelectorAll('.rg-page-hero__strook-feit');
    var punten = strook.querySelectorAll('.rg-page-hero__strook-punt');
    var titel = marker.querySelector('.rg-page-hero__title');
    if (smal && feiten.length >= 3 && titel) {
      var cijfers = document.createElement('p');
      cijfers.className = 'rg-page-hero__cijfers';
      cijfers.appendChild(feiten[0]);
      cijfers.appendChild(document.createTextNode(' '));
      if (punten[0]) cijfers.appendChild(punten[0]);
      cijfers.appendChild(document.createTextNode(' '));
      cijfers.appendChild(feiten[1]);
      titel.insertAdjacentElement('afterend', cijfers);
      if (punten[1]) punten[1].remove();
      strook.classList.add('rg-page-hero__strook--onder');
    }
    slider.insertAdjacentElement('afterend', strook);
    strook.removeAttribute('hidden');
  }
  if (smal) {
    var logos = marker.querySelector('.rg-page-hero__logos');
    var meerLink = document.querySelector('.rg-band__meer');
    if (logos && meerLink) {
      meerLink.insertAdjacentElement('afterend', logos);
      logos.classList.add('rg-page-hero__logos--onder');
    }
  }

  /* 9. De overgebleven schermruimte verdelen. Ward, 5 november: meer ruimte
     tussen menu en titel, en de link onder de band "praktisch onderaan"
     het scherm, met lucht tussen de slider en de link.

     WAAROM JS EN GEEN VASTE GETALLEN. Gemeten op 5 november (replica, link
     onder de band t.o.v. de vouw): 1931x1112 heeft 61 px over, 1738x1001
     zit 50 px te kort, 1512x890 29 px te kort, 1280x800 112 px te kort. De
     ruimte hangt dus af van het venster van de bezoeker, inclusief zoom en
     browserbalken, en dat is van hieruit niet te raden. Daarom meet dit hoe
     ver de link van de vouw staat en verdeelt wat er over is, in plaats van
     een getal te kiezen dat op het ene scherm klopt en op het andere niet.

     Wat er gebeurt: --rg-lucht (px) op <html>, gelezen door CSS-sectie 55.13.
     Nul als er niets over is (korte schermen, mobiel): dan verandert er
     niets. Maximaal 220 px, anders wordt een heel hoog scherm een lege
     pagina. 24 px blijft bewust vrij onder de link. Alleen vanaf 992 px;
     eronder is de ruimte schaars en bepaalt het 375x667-budget alles. */
  (function verdeelRuimte() {
    var wortel = document.documentElement;
    var link = document.querySelector('.rg-band__meer');
    if (!link || !window.matchMedia) return;
    var breed = window.matchMedia('(min-width: 992px)');
    var LUCHT_ONDER = 24, MAX = 220, wacht = null;

    function meet() {
      if (!breed.matches) { wortel.style.removeProperty('--rg-lucht'); return; }
      wortel.style.setProperty('--rg-lucht', '0px');
      var onder = link.getBoundingClientRect().bottom + window.pageYOffset;
      var over = window.innerHeight - onder - LUCHT_ONDER;
      wortel.style.setProperty('--rg-lucht',
        Math.round(Math.max(0, Math.min(MAX, over))) + 'px');
    }
    meet();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(meet);
    window.addEventListener('load', meet);
    window.addEventListener('resize', function () {
      clearTimeout(wacht);
      wacht = setTimeout(meet, 120);
    });
  })();
})();

/* =====================================================================
   CIRKELPIJL — proef, 5 november 2026. Zet html.rg-cirkelpijl, waarmee
   CSS-sectie 56 de pijl in elke primaire knop een crème cirkel geeft,
   sitewide. Dit is de terugdraaiknop: deze ene regel weg en de knoppen
   staan weer zoals sectie 8 ze zet, op elke pagina, zonder plakken.
   Staat hier als losse regel zodat hij niet aan de band of aan een
   pagina hangt. Zie sectie 56 voor de afweging.
   ===================================================================== */
document.documentElement.classList.add('rg-cirkelpijl');


/* =====================================================================
   PRODUCTFOTO'S OP DE JUISTE MAAT — 10 november 2026
   =====================================================================
   Gemeten op de live site (docs/metingen/2026-11-10-site-laden/): de
   producttegels (listing, slider, band, zoekresultaten) hebben een srcset
   met een 400w- en een 800w-bestand, maar het thema zet sizes op
   "(min-width: 0px) 500px, 100vw". Een tegel is 122 tot 232 px breed, dus
   de browser had aan 400w ruim genoeg, en pakt toch 800w. Op de eindejaars-
   pagina zijn dat voor de negen tegels van de band 3.238 kB (800w) tegenover
   936 kB (400w): 72% minder, met dezelfde scherpte op de getoonde maat.
   Wat dit doet: voor elke tegelfoto die nog niet geladen is, de echte
   getoonde breedte in sizes zetten, begrensd op 2x dichtheid (een telefoon
   met 3x vraagt dan niet om 3x; productfoto's op een witte tegel verdragen
   dat, en de bronnen zijn vaak maar 500 px). Foto's die al geladen zijn of al
   onderweg (currentSrc gezet) blijven met rust: opnieuw kiezen zou ze dubbel ophalen. Foto's zonder getoonde
   breedte (verborgen) worden later nog eens geprobeerd, maximaal 20 keer.
   Staat achteraan omdat de band-JS hierboven eerst de klonen moet maken
   en de breedte van de tegels vast moet leggen.
   Niet de PDP-galerij: die heeft de grote variant nodig. */
(function () {
  var echt = window.devicePixelRatio || 1;
  var dichtheid = Math.min(echt, 2);
  var wacht = 0;

  function pas() {
    var lijst = document.querySelectorAll('.product-box img[srcset], .product-image-wrapper img[srcset]');
    var metingen = [];
    Array.prototype.forEach.call(lijst, function (img) {
      if (img.dataset.rgSizes === 'ok') return;
      if ((img.complete && img.naturalWidth) || (!img.complete && img.currentSrc)) { img.dataset.rgSizes = 'ok'; return; }
      var poging = parseInt(img.dataset.rgSizes || '0', 10);
      if (poging >= 20) return;
      var w = img.getBoundingClientRect().width;
      if (w > 0) metingen.push([img, w]);
      else img.dataset.rgSizes = String(poging + 1);
    });
    metingen.forEach(function (m) {
      m[0].sizes = Math.max(1, Math.round(m[1] * dichtheid / echt)) + 'px';
      m[0].dataset.rgSizes = 'ok';
    });
  }

  pas();
  if (window.MutationObserver && document.body) {
    new MutationObserver(function () {
      if (wacht) return;
      wacht = requestAnimationFrame(function () { wacht = 0; pas(); });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

/* ---- LOGO-CAROUSEL OP DE HOME: alt-teksten en een kapotte link
 * Het klantlogo-blok komt uit het CMS met alt="Slide 4" ... "Slide 20" (en
 * dezelfde tekst als title), en het Franciscus-logo linkt naar
 * href="Franciscus Ziekenhuis": een relatieve URL zonder slash en met een
 * spatie, dus een klik gaf een 404. Hier uit de bestandsnaam een alt maken
 * ("Logo Heineken.svg" -> "Heineken"). Zonder herkenbare naam ("Laag 3.png",
 * een laagnaam uit het ontwerpbestand) wordt het logo decoratief (alt="") in
 * plaats van een verzonnen naam. Een href die geen pad, anker of schema heeft,
 * gaat weg, zodat het logo geen kapotte link meer is. */
(function () {
  var imgs = document.querySelectorAll('.carousel-item .card-img img[alt^="Slide "]');
  if (!imgs.length) return;
  Array.prototype.forEach.call(imgs, function (img) {
    var naam = '';
    try { naam = decodeURIComponent((img.getAttribute('src') || '').split('?')[0].split('/').pop()); } catch (e) { naam = ''; }
    naam = naam.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\b(logo|png|svg|jpe?g|webp)\b/gi, ' ').replace(/\b20\d\d\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!naam || /^laag\s*\d+$/i.test(naam)) { img.setAttribute('alt', ''); img.removeAttribute('title'); }
    else { img.setAttribute('alt', naam); img.setAttribute('title', naam); }
    var a = img.closest('a[href]');
    if (a && !/^(https?:|mailto:|tel:|\/|#)/i.test(a.getAttribute('href') || '')) a.removeAttribute('href');
  });
})();

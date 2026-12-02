# Offerteformulier op meer pagina's, 18 november 2026

## Aanleiding
Ward: het offerteformulier moet op meer pagina's kunnen staan (thema-pagina's, kerst, home).

## Wat er al kon, en wat niet
- Het formulier is een CMS-blok van de cioform-plugin (`cms-block-cioform`). Dat blok werkt op elke landingspagina
  (blokkentest 2 november) en wordt door onze CSS al overal gelijk gestyled (sectie 40c, `.block-cioform-container`).
- **De meting hangt aan het formulier-id**, niet aan de pagina: GTM-trigger 9 "Verzending offerte aanvraag formulier"
  filtert op `Form ID = form_018e5c1092a47207896e05675fea9324`. Een nieuw aangemaakt formulier krijgt een ander id en geeft
  dus géén `generate_lead` en geen Ads-conversie. Daarom: op elke pagina hetzelfde formulier kiezen als op /offerte.
- Het knop-label "Vraag offerte aan" stond in `rootedgoods.js` (1.5b) vast aan het pad `/offerte`. Op een andere pagina zou
  het "Versturen" zijn geweest. Nu gekoppeld aan `cioFormId` van het formulier.

## Wat er gebouwd is
- `rootedgoods.js` 1.5b: label op `cioFormId`, niet op het pad.
- `rootedgoods.css`: `h2.rg-contact-head__title` krijgt dezelfde stijl als de h1, en `.rg-contact-head--inline` (compacter, lucht erboven).
- `blokken-def/offerte-inline.html` (+ `plakklaar/`): compacte kop met h2 voor boven het formulier.

## Gemeten (`test.mjs`, `uitvoer.json`; `tracking-test.mjs`, `tracking-uitvoer.json`)
Headless Chromium, lokale JS en CSS in plaats van de `.min`-bestanden. De pagina `/eindejaarsgeschenken` kreeg de HTML van
`/offerte` (simulatie van "formulierblok op een themapagina").
| Geval | Knop | Overig |
|---|---|---|
| `/offerte` live | Vraag offerte aan | kop h1 48 px, geen "Formular Titel" |
| `/contact` live | Versturen (ongewijzigd) | ander formulier-id |
| Andere pagina, 1280 px | Vraag offerte aan | kop h2 38,4 px, geen horizontale scroll |
| Andere pagina, 390 px | Vraag offerte aan | kop h2 27,2 px, geen horizontale scroll |

Tracking op die andere pagina, met cookies geaccepteerd en het versturen onderschept (niets naar de server, niets naar Google):
`form_start`, `form_submit`, `generate_lead` met `form_id=offerte-aanvraag` naar GA4 (G-VT3YF07ZGB) en conversie-aanroepen naar
Google Ads (18482560146).

## Niet gemeten
- Een echt CMS-blok op een echte pagina. De simulatie levert dezelfde markup, maar of het kiezen van hetzelfde formulier in de
  CMS-editor hetzelfde `form_...`-id geeft is niet bevestigd. Eerste test na het plakken: één pagina, controleer in de bron
  dat `cioFormId` `018e5c1092a47207896e05675fea9324` is.
- Of GA4 en Ads de aanroepen accepteren (ze zijn geblokkeerd), en een echte telefoon.
- Welke pagina de aanvraag kwam: GA4 weet het (`page_location` bij `generate_lead`), de mail aan Rooted Goods niet.
- Na het versturen komt de bezoeker op `/custom-form/send` (generieke bedankpagina), niet terug op de themapagina.
- Geen akkoordvinkje of privacylink bij het formulier; de plugin kent geen checkbox (blokkentest 2 november).

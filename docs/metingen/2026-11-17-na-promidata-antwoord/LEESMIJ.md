# Na het antwoord van Promidata, 17 november 2026

- `ruw-controle.txt`: 10 rondes van 3 aanvragen (Google, de Citizen-productpagina, `/alle-producten/`),
  elke aanvraag via `../2026-11-12-pdp-traag/controle.sh`, 17 november rond 13:50. Let op: het label
  `allcss` in de uitvoer is in werkelijkheid `https://rootedgoods.eu/alle-producten/` (verkeerd gelabeld
  bij het draaien). Uitkomst: 30 van 30 aanvragen 200, langste 1,30 s (productpagina, eerste ronde), de rest onder 0,4 s.
  De stokkende verbindingen van 12 november kwamen dus niet terug in deze 10 minuten.
- `psi-home-mobile.json` / `psi-home-desktop.json`: PageSpeed op de home. Geen veldgegevens (CrUX) beschikbaar,
  noch voor de URL noch voor de origin: te weinig Chrome-verkeer. Mobiel 63, desktop 97, serverrespons 20 ms.

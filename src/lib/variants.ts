/** Poprawne warianty form. Ocena jest ścisła, więc nie wolno karać za dopuszczalną formę. */
export const PLURAL_ALT: Record<string, string[]> = {
  Wort: ['Worte'], Schal: ['Schale'], Junge: ['Jungs'], Konto: ['Kontos', 'Konti'], Geschmack: ['Geschmäcke'],
  Kragen: ['Krägen'], Magen: ['Magen'], Stau: ['Staue'], Denkmal: ['Denkmale'], Krankenwagen: ['Krankenwägen'],
  Regenbogen: ['Regenbogen'], Klima: ['Klimata'], Ding: ['Dinger'], Fleck: ['Flecken'], Schluck: ['Schlücke'],
  Vormund: ['Vormünder'], Pfau: ['Pfaue'], Verdacht: ['Verdächte'], Thema: ['Themata'], Festmahl: ['Festmähler'],
  Erlass: ['Erlässe'], Dilemma: ['Dilemmata'], Kleinod: ['Kleinodien'], Faktotum: ['Faktoten'], Pensum: ['Pensa'],
  Intermezzo: ['Intermezzi'], Stigma: ['Stigmen'], Lager: ['Läger'],
  // rzeczowniki odprzymiotnikowe: „die Angestellten” obok „Angestellte”
  Erwachsene: ['Erwachsene'], Verwandte: ['Verwandte'], Jugendliche: ['Jugendliche'], Bekannte: ['Bekannte'], Angestellte: ['Angestellte'], Vorgesetzte: ['Vorgesetzte'], Reisende: ['Reisende'], Obdachlose: ['Obdachlose'], Abgeordnete: ['Abgeordnete'], Ehrenamtliche: ['Ehrenamtliche'], Angehörige: ['Angehörige'], Gelehrte: ['Gelehrte'], Angeklagte: ['Angeklagte'],
}
export const PRAET_ALT: Record<string, string[]> = {
  backen: ['buk'], senden: ['sandte'], einwenden: ['wendete ein'], hängen: ['hängte'],
}
export const PART_ALT: Record<string, string[]> = {
  senden: ['hat gesandt'], einwenden: ['hat eingewendet'], tauchen: ['ist getaucht'], pendeln: ['hat gependelt'],
  taumeln: ['hat getaumelt'], schimmeln: ['ist geschimmelt'], schwimmen: ['hat geschwommen'], reiten: ['hat geritten'],
  tanzen: ['ist getanzt'], klettern: ['hat geklettert'], verderben: ['hat verdorben'], sitzen: ['ist gesessen'],
  stehen: ['ist gestanden'], liegen: ['ist gelegen'], hängen: ['hat gehängt', 'ist gehangen'], frohlocken: ['hat gefrohlockt'],
  mäandern: ['ist mäandert'], salbadern: ['hat gesalbadert'], trampen: ['hat getrampt'], anfangen: ['ist angefangen'],
  fahren: ['hat gefahren'], fliegen: ['hat geflogen'], springen: ['hat gesprungen'], treten: ['ist getreten'],
  ziehen: ['ist gezogen'], brechen: ['ist gebrochen'], landen: ['hat gelandet'], wuchern: ['ist gewuchert'],
  laufen: ['hat gelaufen'], abbiegen: ['hat abgebogen'], ausziehen: ['ist ausgezogen'], hinken: ['ist gehinkt'],
}

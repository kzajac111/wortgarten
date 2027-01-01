# Wortgarten 🌷

Aplikacja do nauki niemieckich słówek dla osób, które nie zaczynają od zera. Miesza słowa z wybranych poziomów (A1–C2) i 20 życiowych kategorii. Działa w przeglądarce, offline i bez konta; najlepiej na iPhonie i iPadzie.

## Co jest w środku

- ok. 3000 haseł z polskimi znaczeniami (zwykle kilka synonimów), formami i przykładowym zdaniem
- pisanie odpowiedzi w obu kierunkach, obrazki, rebusy ze złożeń, rodzajniki, liczba mnoga, formy czasowników, zdania z luką
- ścisłe ocenianie: wielkość liter, umlauty i ß mają znaczenie
- słowo jest nauczone po 4 poprawnych odpowiedziach w różnych dniach, potem wraca po 14, 30, 90 i 180 dniach

## Wdrożenie na GitHub Pages

1. Utwórz puste repozytorium na GitHubie i wypchnij do niego gałąź `main`.
2. W repozytorium: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Każdy push na `main` testuje, buduje i publikuje aplikację. Pierwszy raz uruchomisz też ręcznie w zakładce **Actions**.

Adres: `https://<użytkownik>.github.io/<repozytorium>/`. Nazwa repozytorium jest dowolna.

Na iPhonie i iPadzie otwórz adres w Safari i wybierz **Udostępnij → Do ekranu początkowego**. Ucz się zawsze z ikony: Safari i aplikacja z ikony mają osobną pamięć.

## Praca lokalna

```sh
npm install
npm run dev      # podgląd
npm test         # testy silnika i spójności bazy słów
npm run build    # wersja produkcyjna w dist/
```

## Dodawanie i poprawianie słów

Pliki `data/<poziom>….txt`, jedno hasło w wierszu; `# nazwa` zaczyna kategorię.

```
hasło | formy | znaczenia po średniku | zdanie z {luką} | emoji (opcjonalnie)
der Apfel|Äpfel|jabłko|Im Korb liegen drei rote {Äpfel}.|🍎
gehen|ging, ist gegangen|iść; chodzić; pójść|Gestern sind wir ins Kino {gegangen}.
aufräumen|r+auf|sprzątać; posprzątać|Hast du dein Zimmer schon {aufgeräumt}?
schnell||szybki; szybko|Der ICE ist ein sehr {schneller} Zug.
```

- liczba mnoga: pełna forma, `+e` (końcówka), `=` (bez zmian), `-` (brak), `pl` (tylko mnoga)
- czasowniki regularne: `r` (haben), `rs` (sein), `r+auf` (rozdzielny)
- hasło jest identyfikatorem postępu, więc zmiana jego zapisu zeruje postęp tego słowa
- poprawne warianty form (np. *Kontos/Konten*): `src/lib/variants.ts`; rebusy: `data/rebus.txt`
- nazwa aplikacji: `src/config.ts`, `index.html`, `public/manifest.webmanifest`

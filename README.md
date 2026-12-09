# Kalendarz rodzinny – generator stron

Aplikacja w przeglądarce do składania stron kalendarza ściennego ze zdjęć rodzinnych:
okładka + 12 miesięcy, eksport do JPG/PNG (ZIP) albo jednego PDF do drukarni.

## Uruchomienie

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # statyczna wersja w dist/ (działa z dowolnego katalogu)
```

Wdrożenie na GitHub Pages: workflow `.github/workflows/pages.yml` buduje i publikuje aplikację
po każdym pushu na `master` (w ustawieniach repo: Settings → Pages → Source: GitHub Actions).

Wymagany Node 20+. Przed `dev` i `build` skrypt `scripts/sync-stickers.mjs`
kopiuje wybrane naklejki z `@twemoji/svg` do `public/stickers/` (katalog jest w `.gitignore`).

## Co potrafi

- **Pula zdjęć.** W zakładce „Zdjęcia” wgrywasz od razu wszystkie zdjęcia, a potem wybierasz z nich do pól:
  klik w miniaturę wstawia ją do zaznaczonego pola (albo do kolejnego pustego na stronie), można też przeciągnąć
  miniaturę na pole. Kliknięcie pustego pola na stronie pokazuje pasek z pulą (nieużyte zdjęcia na początku).
  Użyte zdjęcia mają znaczek ✓ (z liczbą stron), a filtr pokazuje wszystkie, nieużyte albo użyte. Każde wgrane
  zdjęcie, także przeciągnięte bezpośrednio na stronę, trafia do puli.
- **Szablony 1–5 zdjęć na stronę.** Dla każdej liczby zdjęć są 4 układy (kolumny, siatki, mozaiki
  i „rozsypane” zdjęcia pod kątem). Szablon wybierasz osobno dla każdego miesiąca, jest też przycisk
  „użyj we wszystkich miesiącach”. Przycisk „Po jednym zdjęciu na miesiąc…” wgrywa do 12 zdjęć naraz
  (w kolejności nazw plików) i każdemu miesiącowi ustawia szablon „Jedno zdjęcie”.
- **Same zdjęcia.** „Same zdjęcia (ZIP)” eksportuje jeden plik na każdy miesiąc (bez okładki), bez tła,
  kalendarza, ramek i naklejek. Miesiąc z jednym zdjęciem daje to zdjęcie wykadrowane jak w edytorze, w pełnej
  rozdzielczości pliku. Miesiąc z kilkoma zdjęciami daje jeden kolaż ułożony jak na stronie (te same proporcje,
  odstępy i obroty, białe tło, dłuższy bok najwyżej 8000 px). Zawsze powstaje najwyżej 12 plików.
- **Zdjęcia.** Wgrywasz przyciskiem albo przeciągasz z pulpitu na pole. Kadr ustawiasz, przeciągając
  zdjęcie, a powiększasz kółkiem myszy lub suwakiem. Ramka do wyboru: brak, biała albo polaroid.
  Do tego odstęp, zaokrąglenie i cień.
- **Tła.** 10 pastelowych kolorów, 7 gradientów i 9 wzorów (groszki, paski, kratka, konfetti,
  gwiazdki, serduszka, fale). Wzory są rysowane wektorowo, więc są ostre w każdej rozdzielczości.
  Można wgrać własne tło, ustawić jedno tło na wszystkich stronach albo dobrać tła do pór roku.
- **Naklejki.** Około 100 naklejek Twemoji w 7 kategoriach: kwiaty, serduszka, pogoda, święta,
  zwierzaki, lato, rodzina. Można też wgrać własne PNG/SVG. Naklejki da się przesuwać, skalować,
  obracać, duplikować i usuwać (Delete).
- **Kalendarz.** Polskie nazwy, tydzień od poniedziałku, święta ustawowe (z Wielkanocą i Bożym Ciałem
  liczonymi automatycznie) i okazje rodzinne (Dzień Babci, Matki, Dziecka…). Własne daty, np. urodziny,
  pojawiają się w kratce co roku. Kalendarz może być na dole, na górze, z lewej lub z prawej.
  Do wyboru 3 czcionki i kolory.
- **Formaty.** A3, A4, A5 (pion i poziom), kwadraty 30 × 30 i 21 × 21 cm albo własny wymiar w mm.
  Eksport w 150, 200 lub 300 DPI.
- **Telefon i tablet.** Na ekranach węższych niż 900 px edytor jest na górze, a panele pod nim
  (kliknięcie aktywnej zakładki zwija panel). Przyciski eksportu i lista miesięcy przewijają się w poziomie.
  Telefon trzymany poziomo wraca do układu z panelem z boku. Na ekranach dotykowych zdjęcie przybliża się,
  rozsuwając dwa palce, a uchwyty naklejek są większe.
- **Autozapis.** Każda zmiana projektu od razu zapisuje się w localStorage, a pliki zdjęć w IndexedDB,
  więc po odświeżeniu lub zamknięciu karty nic nie znika. Projekt z wcześniejszych wersji (IndexedDB) przenosi się sam.
  Zdjęcia większe niż 5000 px są przy wgrywaniu zmniejszane.

## Struktura

```
src/
  lib/templates.ts     szablony (prostokąty 0..1 w obszarze zdjęć)
  lib/backgrounds.ts   presety teł i rysowanie wzorów
  lib/calendar.ts      nazwy miesięcy, święta, Wielkanoc
  lib/layout.ts        układ strony w milimetrach
  lib/export.ts        eksport PNG/JPG, ZIP, PDF
  lib/assets.ts        pliki w IndexedDB + cache obrazów
  components/          scena Konva (PageView, PhotoSlot, CalendarBlock) i panele
  stickers/catalog.json  lista naklejek (kody Twemoji) – dopisz kod, by dodać naklejkę
```

Całą stronę liczy się w milimetrach. Podgląd skaluje ją do okna, a przy eksporcie ta sama scena
jest renderowana z `pixelRatio` odpowiadającym wybranemu DPI.

## Licencje

Grafiki naklejek: [Twemoji](https://github.com/jdecked/twemoji) © Twitter, Inc. i inni,
[CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/). Czcionki: Nunito, Playfair Display
i Caveat (SIL OFL) przez Fontsource.

export const MONTHS = [
  'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
  'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień',
];
export const MONTHS_GENITIVE = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];
export const MONTHS_SHORT = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];
export const WEEKDAYS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];

export interface DayMark {
  holiday?: string; // dzień ustawowo wolny
  occasions: string[]; // okazje rodzinne i własne wydarzenia
}

/** Niedziela Wielkanocna – algorytm Meeusa/Jonesa/Butchera. */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Dni ustawowo wolne od pracy w Polsce (stan od 2025 r. – z Wigilią). */
export function polishHolidays(year: number): Map<string, string> {
  const easter = easterSunday(year);
  const list: [Date, string][] = [
    [new Date(year, 0, 1), 'Nowy Rok'],
    [new Date(year, 0, 6), 'Trzech Króli'],
    [easter, 'Wielkanoc'],
    [addDays(easter, 1), 'Poniedziałek Wielkanocny'],
    [new Date(year, 4, 1), 'Święto Pracy'],
    [new Date(year, 4, 3), 'Święto Konstytucji 3 Maja'],
    [addDays(easter, 49), 'Zielone Świątki'],
    [addDays(easter, 60), 'Boże Ciało'],
    [new Date(year, 7, 15), 'Wniebowzięcie NMP'],
    [new Date(year, 10, 1), 'Wszystkich Świętych'],
    [new Date(year, 10, 11), 'Święto Niepodległości'],
    [new Date(year, 11, 24), 'Wigilia'],
    [new Date(year, 11, 25), 'Boże Narodzenie'],
    [new Date(year, 11, 26), 'Drugi dzień świąt'],
  ];
  return new Map(list.map(([d, n]) => [key(d.getMonth(), d.getDate()), n]));
}

/** Okazje rodzinne (nie są dniami wolnymi). */
export function familyOccasions(year: number): Map<string, string> {
  const easter = easterSunday(year);
  const list: [Date, string][] = [
    [new Date(year, 0, 21), 'Dzień Babci'],
    [new Date(year, 0, 22), 'Dzień Dziadka'],
    [new Date(year, 1, 14), 'Walentynki'],
    [new Date(year, 2, 8), 'Dzień Kobiet'],
    [addDays(easter, -46), 'Popielec'],
    [new Date(year, 4, 26), 'Dzień Matki'],
    [new Date(year, 5, 1), 'Dzień Dziecka'],
    [new Date(year, 5, 23), 'Dzień Ojca'],
    [new Date(year, 11, 6), 'Mikołajki'],
    [new Date(year, 11, 31), 'Sylwester'],
  ];
  return new Map(list.map(([d, n]) => [key(d.getMonth(), d.getDate()), n]));
}

export function key(month: number, day: number) {
  return `${month}-${day}`;
}

export function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

/** Indeks dnia tygodnia z poniedziałkiem jako 0. */
export function mondayIndex(year: number, month: number, day: number) {
  return (new Date(year, month, day).getDay() + 6) % 7;
}

/** Rok i miesiąc dla strony kalendarza (1..12) przy danym miesiącu startowym. */
export function pageMonth(startYear: number, startMonth: number, pageIndex: number) {
  const m = startMonth + pageIndex - 1;
  return { year: startYear + Math.floor(m / 12), month: m % 12 };
}

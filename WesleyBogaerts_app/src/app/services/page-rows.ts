// Hoeveel rijen van een tabel passen er op het scherm, zodat het kader van de lijst tot onderaan gevuld is?
// Het vak rond de tabel (klasse table-scroll, zie styles.css) krijgt alle hoogte die overblijft in het kader.
// We meten dat vak en delen door de hoogte van 1 rij (--row-height in tokens.css is 3rem).
// 1 rij gaat eraf voor de kop van de tabel. Smaller dan 1200px is de tabel een lijst en mag de pagina
// langer zijn dan het scherm: dan gewoon 10. Staat de tabel nog niet op het scherm, dan ook 10.
export function rowsThatFit(): number {
  const box = document.querySelector('.table-scroll');
  if (window.innerWidth < 1200 || box === null) {
    return 10;
  }
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  // De hoogte van 1 rij staat in tokens.css (--row-height, in rem)
  const rowRem = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--row-height'));
  return Math.max(3, Math.floor(box.clientHeight / (rowRem * rem)) - 1);
}

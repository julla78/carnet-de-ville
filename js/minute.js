/* ==========================================================================
   Ma boussole › « 🫧 Une minute pour moi » : un exercice de pleine conscience
   d'une minute par jour, avec un minuteur. Repris de Dormir › Méditer (19 déc.).
   Reformulé d'après la Mental Health Foundation, le NHS et Psycom ; programmes
   de huit semaines : Khoury et coll., J Psychosom Res, 2015 (29 études).
   ========================================================================== */
const MINUTE = [
  // [emoji, titre, consigne, pourquoi ça marche (source qui correspond à CET exercice)]
  ["🌬️", "Suivre son souffle", "Respire normalement et suis l'air qui entre et qui sort. L'esprit part ailleurs ? Ramène-le au souffle, sans te juger.",
    "Quatre courtes séances d'attention au souffle ont suffi à réduire la fatigue et l'anxiété, et à mieux se concentrer. (Zeidan et coll., 2010)"],
  ["🧍", "Parcourir le corps", "Yeux fermés ou baissés, promène ton attention des pieds jusqu'aux mains. Remarque juste ce que tu sens.",
    "Pratiqué régulièrement, ce « scan du corps » réduit un peu le stress et aide à mieux sentir ce qui se passe en soi. (Gan et coll., 2022, méta-analyse)"],
  ["👂", "Écouter", "Écoute les sons autour de toi, dans le métro ou au parc. Un son, tu le nommes, tu passes au suivant.",
    "L'écoute des sons est un exercice de base des programmes de pleine conscience, qui réduisent le stress chez l'adulte en bonne santé. (Khoury et coll., 2015, 29 études)"],
  ["👀", "Regarder", "Choisis une chose (un nuage, un arbre, l'eau) et observe-la comme si tu la voyais pour la première fois.",
    "Regarder 40 secondes un coin de verdure suffisait à mieux se concentrer ensuite. (Lee et coll., 2015)"],
  ["🚶", "Marcher lentement", "Sens chaque pas : le pied qui se pose, le poids qui passe, le rythme du souffle.",
    "Quelques minutes de marche attentive améliorent l'humeur tout de suite, et pratiquée chaque semaine elle réduit le stress. (Edwards et coll., 2018 ; Teut et coll., 2013)"],
  ["🐢", "Respirer lentement", "Inspire doucement en comptant jusqu'à 4, expire en comptant jusqu'à 6. Recommence jusqu'au bout de la minute.",
    "Respirer lentement, vers six respirations par minute, calme le corps et apaise. (Zaccaro et coll., 2018, revue de 15 études)"],
];
const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
let shift = 0, timer = null, left = 0;

export function renderMinute() {
  const [e, t, d, w] = MINUTE[(day() + shift) % MINUTE.length];
  return `
  <section class="bmin" id="bous-minute">
    <div class="bmin__card">
      <span class="bmin__e" aria-hidden="true">${e}</span>
      <strong class="bmin__t">${t}</strong>
      <p class="bmin__d">${d}</p>
      <button class="xgo bmin__go" data-mingo aria-live="polite">${timer ? `⏳ ${left} s` : "▶ 1 minute"}</button>
    </div>
    <button class="obc__chg" data-minother>↻ Un autre exercice</button>
    <details class="tcard__why"><summary>🔬 Pourquoi ça marche</summary><p>${w}</p></details>
  </section>`;
}

function paint(root) {
  const b = root.querySelector("[data-mingo]");
  if (b) b.textContent = timer ? `⏳ ${left} s` : left === 0 && b.dataset.done ? "✓ C'est fait. 🌿" : "▶ 1 minute";
}
export function onMinuteClick(e, root) {
  const t = e.target;
  if (t.closest("[data-minother]")) {
    shift += 1; clearInterval(timer); timer = null;
    root.querySelector("#bous-minute").outerHTML = renderMinute();
    return true;
  }
  const go = t.closest("[data-mingo]");
  if (go) {
    if (timer) { clearInterval(timer); timer = null; left = 0; delete go.dataset.done; paint(root); return true; }
    left = 60; delete go.dataset.done;
    timer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(timer); timer = null; left = 0;
        const b = root.querySelector("[data-mingo]"); if (b) b.dataset.done = "1";
        try { navigator.vibrate?.(200); } catch {}
      }
      paint(root);
    }, 1000);
    paint(root);
    return true;
  }
  return false;
}

/* Chargé par paroles.html?id=NUMÉRO (iframe sandbox du Boost).
   Insère le module d'intégration officiel de Genius, puis transmet la hauteur
   du contenu à l'application pour que le cadre s'ajuste sans barre de défilement. */
(function () {
  if (self.origin !== "null") return; // hors du cadre isolé (page ouverte seule) : Genius n'est pas chargé
  var id = (new URLSearchParams(location.search).get("id") || "").replace(/\D/g, "");
  if (!id) { parent.postMessage({ paroles: "erreur" }, "*"); return; }
  // document.write pendant le chargement de la page : c'est ainsi que fonctionne le module Genius.
  document.write('<div id="rg_embed_link_' + id + '" class="rg_embed_link" data-song-id="' + id + '"></div>' +
    '<script crossorigin src="https://genius.com/songs/' + id + '/embed.js"><\/script>');
  function report() {
    var ok = document.querySelector(".rg_embed, .rg_embed_body");
    parent.postMessage({ paroles: ok ? "ok" : "erreur", h: document.documentElement.scrollHeight }, "*");
  }
  window.addEventListener("load", function () {
    report();
    if (window.ResizeObserver) new ResizeObserver(report).observe(document.body);
  });
})();

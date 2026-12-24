/* Ma boussole : « Ma boîte à outils » (4 parties au choix, chacune son format)
   et, en dessous, « Le défi du jour » : 3 situations par jour, retour expliqué, sans score.
   Les situations reviennent selon des boîtes de Leitner : une situation ratée revient
   le lendemain, une réussie s'espace (1, 3, 7, 14, 30 jours). Mots neutres : aucun nom de
   méthode ni de diagnostic. Exercices rédigés avec nos mots, d'après des techniques
   connues et évaluées (voir tools/guides-sources.md). État : carnet.exos. */
import { carnet, save } from "./store.js";
import { esc, copyText } from "./util.js";

export const FILTRES = [
  ["boucle", "🌀", "Ça tourne en boucle", "jade"],
  ["stress", "😰", "Le stress monte", "indigo"],
  ["eviter", "🫣", "J'évite quelque chose", "marigold"],
  ["remettre", "🐌", "Je remets à plus tard", "jade"],
  ["gris", "🌧️", "Plus d'élan", "indigo"],
  ["critique", "🗯️", "Je me critique", "hibiscus"],
  ["tension", "🔥", "En tension avec quelqu'un", "hibiscus"],
  ["sommeil", "😴", "Le sommeil ne vient pas", "indigo"],
  ["affirmer", "🙊", "J'ai du mal à dire les choses", "hibiscus"],
  ["bien", "🌻", "Envie de me sentir mieux", "marigold"],
];

/* id, filtres, emoji, titre, quand, durée, 3 étapes */
export const EXOS = [
  { id: "boite", f: ["boucle", "sommeil"], e: "📦", t: "La boîte à soucis", when: "Quand une inquiétude revient sans cesse.", dur: "3 min",
    s: ["Écris le souci en une phrase.", "Demande-toi : est-ce que je peux agir dessus ? Si oui, note la toute première action et quand.", "Sinon, range-le pour ton quart d'heure soucis (une heure fixe, pas le soir) et reviens à ce que tu faisais."] },
  { id: "comment", f: ["boucle"], e: "🧭", t: "Du « pourquoi » au « comment »", when: "Quand on se repose la même question sans avancer.", dur: "3 min",
    s: ["Repère la question qui tourne : « pourquoi ça m'arrive ? »", "Change-la en « comment » : « comment avancer d'un petit pas ? »", "Note une réponse concrète, même minuscule."] },
  { id: "ici", f: ["boucle", "stress"], e: "🎯", t: "Revenir ici et maintenant", when: "Quand la tête est ailleurs et s'emballe.", dur: "2 min",
    s: ["Pose les pieds à plat et sens le contact avec le sol.", "Décris dans ta tête ce que tu fais, comme une reporter : « je suis dans le train, je regarde la vitre… »", "Quand la pensée revient, dis-toi « pensée », sans te gronder, et reprends la description."] },
  { id: "souffle", f: ["stress", "tension", "sommeil"], e: "🫁", t: "Respirer lentement", when: "Quand le cœur s'accélère ou que la tension monte.", dur: "2 min",
    s: ["Inspire par le nez en comptant jusqu'à 4.", "Expire doucement par la bouche en comptant jusqu'à 6.", "Recommence une dizaine de fois : l'expiration plus longue calme le corps."] },
  { id: "sens", f: ["stress"], e: "🖐️", t: "Le 5-4-3-2-1", when: "Quand l'inquiétude prend toute la place.", dur: "2 min",
    s: ["Nomme 5 choses que tu vois.", "Puis 4 que tu sens au toucher et 3 que tu entends.", "Puis 2 odeurs et 1 goût. Les sens ramènent l'attention ici."] },
  { id: "muscles", f: ["stress", "sommeil"], e: "💪", t: "Serrer, relâcher", when: "Quand le corps est tendu (mâchoire, épaules).", dur: "4 min",
    s: ["Serre les poings 5 secondes, puis relâche 10 secondes en sentant la différence.", "Fais pareil avec les épaules, puis le visage.", "Finis par trois longues expirations."] },
  { id: "escalier", f: ["eviter"], e: "🪜", t: "L'escalier des petits pas", when: "Quand on évite une situation qui fait peur.", dur: "8 min",
    s: ["Écris ce que tu évites, puis 5 marches, de la plus facile (regarder le site) à la plus dure.", "Fais la première marche, et reste dans la situation jusqu'à ce que l'inquiétude baisse un peu.", "Quand une marche devient facile, passe à la suivante."] },
  { id: "prediction", f: ["eviter", "critique"], e: "🔮", t: "Prédiction contre réalité", when: "Quand on est sûre que ça va mal se passer.", dur: "5 min",
    s: ["Avant : écris ce que tu crains, et à quel point tu y crois, sur 10.", "Fais-le quand même, en petit.", "Après : qu'est-ce qui s'est vraiment passé ? Compare avec ta prédiction."] },
  { id: "cinq", f: ["remettre", "gris"], e: "⏱️", t: "Juste 5 minutes", when: "Quand une tâche paraît trop lourde pour commencer.", dur: "5 min",
    s: ["Choisis la tâche.", "Mets un minuteur sur 5 minutes et engage-toi seulement à ça.", "Quand il sonne, tu as le droit d'arrêter. Souvent, on continue."] },
  { id: "etape", f: ["remettre"], e: "✂️", t: "La plus petite étape", when: "Quand on ne sait pas par où commencer.", dur: "3 min",
    s: ["Écris la tâche.", "Découpe jusqu'à une première action de moins de 2 minutes (ouvrir le fichier, écrire le titre).", "Fais-la tout de suite."] },
  { id: "sialors", f: ["remettre", "eviter"], e: "🧩", t: "Le plan « si… alors… »", when: "Quand on se promet de le faire « bientôt ».", dur: "2 min",
    s: ["Choisis le moment : « Si c'est mardi 18 h… »", "Ajoute le lieu et l'action : « …alors je m'assois au café et j'ouvre le dossier. »", "Écris-le dans l'agenda."] },
  { id: "agenda", f: ["gris"], e: "🌱", t: "Une chose agréable, une chose qui compte", when: "Quand on n'a envie de rien.", dur: "5 min",
    s: ["Choisis une activité agréable (un café dehors, une musique) et une qui compte (appeler une amie, ranger un coin).", "Mets-les dans l'agenda avec une heure, sans attendre d'en avoir envie : l'envie vient souvent en faisant.", "Après, note sur 10 le plaisir et la fierté. C'est souvent plus qu'imaginé."] },
  { id: "trois", f: ["gris", "critique", "bien"], e: "✨", t: "Trois bonnes choses", when: "Le soir, quand la journée semble grise.", dur: "3 min",
    s: ["Note trois choses qui se sont bien passées aujourd'hui, même petites.", "Pour chacune, écris ce qui l'a rendue possible.", "Relis-les avant de dormir."] },
  { id: "colonnes", f: ["critique", "boucle"], e: "🗂️", t: "Les trois colonnes", when: "Quand une pensée dure fait mal.", dur: "5 min",
    s: ["La situation, en faits : « J'ai oublié le rendez-vous. »", "La pensée qui est venue (« je suis nulle ») et ce que tu ressens.", "Un regard plus juste : « J'ai oublié une fois, ça arrive. Je m'excuse et je mets un rappel. »"] },
  { id: "amie", f: ["critique"], e: "💬", t: "Comme à une amie", when: "Quand on se parle durement après une erreur.", dur: "3 min",
    s: ["Écris ce que tu te dis.", "Imagine une amie dans la même situation : que lui dirais-tu ?", "Dis-le-toi, avec le même ton."] },
  { id: "pourcontre", f: ["critique", "boucle"], e: "🔎", t: "Pour et contre", when: "Quand une pensée semble vraie mais fait mal.", dur: "5 min",
    s: ["Écris la pensée.", "Deux colonnes : les faits qui la confirment, les faits qui la contredisent.", "Écris une phrase qui tient compte des deux."] },
  { id: "pause", f: ["tension"], e: "⏸️", t: "La pause avant de répondre", when: "Quand la colère monte pendant un échange.", dur: "1 min",
    s: ["Ne réponds pas tout de suite : « Je te redis ça dans dix minutes. »", "Respire lentement, marche un peu.", "Reviens avec une phrase qui commence par « je »."] },
  { id: "demande", f: ["tension", "affirmer"], e: "🗣️", t: "La demande en 4 temps", when: "Quand quelque chose doit changer avec quelqu'un.", dur: "4 min",
    s: ["Les faits, sans jugement : « Ça fait trois fois que la réunion déborde. »", "Ce que je ressens et ce dont j'ai besoin : « Je suis fatiguée, j'ai besoin de partir à l'heure. »", "Une demande précise : « Est-ce qu'on peut finir à 18 h ? »"] },
  { id: "lever", f: ["sommeil"], e: "🛏️", t: "Sortir du lit", when: "Quand on tourne dans son lit depuis longtemps.", dur: "20 min",
    s: ["Si le sommeil ne vient pas après environ 20 minutes, lève-toi.", "Fais quelque chose de calme, lumière douce, sans écran.", "Recouche-toi quand les paupières sont lourdes."] },
  { id: "carnet", f: ["sommeil", "boucle"], e: "📓", t: "Le carnet du soir", when: "Quand la liste de demain empêche de dormir.", dur: "3 min",
    s: ["Une heure avant de dormir, écris ce qui reste à faire demain.", "Pour chaque chose, choisis un moment.", "Ferme le carnet : c'est noté, ça peut attendre."] },
  { id: "non", f: ["affirmer"], e: "🙅‍♀️", t: "Dire non, court et poli", when: "Quand on dit oui alors qu'on pense non.", dur: "2 min",
    s: ["Prépare une phrase courte : « Non merci, ce ne sera pas possible. » Une raison suffit, ou aucune.", "Si l'autre insiste, répète la même phrase, sur le même ton calme.", "Propose autre chose seulement si tu en as envie : « Pas samedi, mais dimanche, oui. »"] },
  { id: "compliment", f: ["affirmer", "bien"], e: "💐", t: "Recevoir et faire un compliment", when: "Quand on a envie de minimiser ou qu'on n'ose pas dire.", dur: "1 min",
    s: ["Quand on te complimente, réponds juste : « Merci, ça me fait plaisir. »", "Résiste à l'envie d'ajouter « oh, ce n'est rien ».", "Fais à ton tour un compliment précis : ce que la personne a fait, pas seulement « c'est bien »."] },
  { id: "critiquerecue", f: ["affirmer", "tension"], e: "🧱", t: "Accueillir une critique", when: "Quand une remarque pique.", dur: "3 min",
    s: ["Écoute jusqu'au bout, sans te défendre tout de suite.", "Demande un exemple précis : « Tu peux me dire quand ? »", "Garde ce qui est juste, et dis calmement ce qui ne l'est pas."] },
  { id: "liens", f: ["bien", "gris"], e: "👯", t: "Un rendez-vous avec des gens", when: "Quand on se sent un peu seule.", dur: "3 min",
    s: ["Choisis une personne ou un groupe : une collègue, un cours, une chorale.", "Écris le message ou l'inscription tout de suite : « Un café jeudi ? »", "Si ça marche, fais-en un rendez-vous régulier : c'est la régularité qui crée les liens."] },
  { id: "gentil", f: ["bien"], e: "🤝", t: "Trois gestes gentils", when: "Pour donner un coup de pouce à une journée banale.", dur: "1 min",
    s: ["Ce matin, choisis trois petits gestes : un café offert, un coup de main, un merci.", "Fais-les dans la même journée : c'est plus efficace que d'en étaler un par jour.", "Le soir, repense à la réaction des gens."] },
  { id: "nature", f: ["bien", "gris"], e: "🌳", t: "Deux heures de nature", when: "Quand on n'a pas vu un arbre de la semaine.", dur: "2 min",
    s: ["Compte ton temps dehors dans la verdure cette semaine.", "Vise environ deux heures en tout, en une ou plusieurs fois.", "Choisis tout de suite un parc ou des berges, et un moment dans l'agenda."] },
  { id: "merci", f: ["bien"], e: "💌", t: "Le message merci", when: "Quand on pense à quelqu'un qui nous a aidée.", dur: "5 min",
    s: ["Pense à une personne qui a compté pour toi, récemment ou il y a longtemps.", "Écris-lui ce que cette personne a fait pour toi et ce que ça t'a apporté, concrètement.", "Envoie-le. Ça fait du bien aux deux."] },
];

/* Situations : une meilleure réponse (ok) et deux pièges en partie vrais : utiles dans un autre
   contexte ou à un autre moment, ou qui marchent sur le coup mais pas à la longue. Même longueur,
   même ton. Retour : dans quel cas le piège serait juste, pourquoi pas ici, et la source.
   L'ordre des réponses est mélangé chaque jour. */
export const SCENES = [
  { id: "s1", f: "boucle", ex: "boite", s: "Il est 23 h. Tu repenses pour la dixième fois à ta remarque en réunion.",
    o: [["Écrire ce qui s'est passé pour y voir plus clair", 0, "Écrire aide vraiment, en journée et pour trouver une action. Mais à 23 h, raconter la scène en détail la rejoue au lieu de la ranger. Mieux : une phrase, puis un rendez-vous demain. (McGowan et Behar, 2013)"],
      ["Noter le souci en une phrase et lui fixer un moment demain", 1, "Oui : une phrase et une heure suffisent pour que le cerveau le lâche. S'il revient, rappelle-toi qu'il a son rendez-vous. (McGowan et Behar, 2013)"],
      ["Faire une méditation guidée pour calmer les pensées", 0, "C'est une bonne habitude à long terme. Mais lancée pour faire taire une pensée précise, elle devient une lutte, et la pensée revient plus fort. Range d'abord le souci, puis détends-toi. (Wenzlaff et Wegner, 2000)"]] },
  { id: "s2", f: "boucle", ex: "comment", s: "Depuis deux jours, tu te demandes « pourquoi je n'ai pas encore d'amies ici ? ».",
    o: [["En parler longuement avec une amie au téléphone", 0, "Se confier fait du bien. Mais repasser ensemble les causes, encore et encore, entretient plutôt la tristesse. Mieux : lui demander une idée concrète pour cette semaine. (Rose, 2002 ; Watkins, 2008)"],
      ["Chercher quel petit pas tenter cette semaine", 1, "Oui : une question en « comment » appelle une action, par exemple un cours où l'on revoit les mêmes personnes chaque semaine. (Watkins, 2008)"],
      ["Te dire que les amitiés prennent du temps, c'est normal", 0, "C'est vrai, et ça rassure. Mais si la pensée tourne depuis deux jours, la rassurer ne suffit pas : les liens se créent en allant vers les gens. Mieux : un petit pas concret. (Watkins, 2008)"]] },
  { id: "s3", f: "stress", ex: "souffle", s: "Dans le métro bondé, ton cœur s'accélère et tu as chaud.",
    o: [["Respirer lentement, en expirant plus longtemps", 1, "Oui : une expiration plus longue que l'inspiration calme le corps en une ou deux minutes, discrètement, même debout. Et tu restes. (Zaccaro et coll., 2018)"],
      ["Descendre une station pour reprendre l'air, puis remonter", 0, "Ça soulage sur le moment, et remonter ensuite montre du courage. Mais sortir dès que ça monte apprend au corps que la sortie est la solution, et la peur revient au prochain trajet. (Craske et coll., 2014)"],
      ["Mettre ta musique et fixer un point pour te concentrer", 0, "Ça aide à patienter. Mais si c'est un bouclier sans lequel le trajet semble impossible, on apprend que le métro n'est supportable qu'avec lui. Mieux : respirer lentement, sans écouteurs si tu peux. (Craske et coll., 2014)"]] },
  { id: "s4", f: "stress", ex: "sens", s: "Avant une présentation, tes pensées partent dans tous les sens.",
    o: [["Relire seulement ta première phrase, puis la dire tout bas", 0, "Connaître son entrée en matière est un bon conseil. Mais juste avant, la réviser encore sert surtout à se rassurer, et l'inquiétude revient aussitôt. Mieux : revenir aux sens. (Rachman, 2002)"],
      ["Revenir à ce que tu vois, touches et entends, deux minutes", 1, "Oui : porter l'attention sur les sens ramène au présent et calme le flot de pensées, sans chercher à les chasser. (Hofmann et coll., 2010)"],
      ["Te dire « je suis capable, je l'ai bien préparée »", 0, "Se parler gentiment est utile. Mais quand l'inquiétude est forte, une phrase positive à laquelle on ne croit qu'à moitié rassure peu, et fait parfois douter davantage. (Wood, Perunovic et Lee, 2009)"]] },
  { id: "s5", f: "eviter", ex: "escalier", s: "Tu aimerais aller à un atelier de théâtre, mais l'idée d'entrer seule te bloque.",
    o: [["Proposer à une amie de venir avec toi la première fois", 0, "Y aller à deux est agréable, et parfois c'est la bonne marche. Mais si c'est la condition pour y aller, la peur d'y aller seule reste intacte. Mieux : une petite marche faite seule. (Wolitzky-Taylor et coll., 2008)"],
      ["Écrire à l'atelier pour poser une question", 1, "Oui : une petite marche réussie rend la suivante plus facile, et l'inquiétude baisse à chaque essai. (Wolitzky-Taylor et coll., 2008)"],
      ["T'inscrire d'abord à un stage en ligne pour te préparer", 0, "Se former est utile. Mais ici, c'est surtout une façon douce de repousser le moment d'entrer dans la salle. Mieux : une petite marche vers l'atelier lui-même. (Wolitzky-Taylor et coll., 2008)"]] },
  { id: "s6", f: "eviter", ex: "prediction", s: "Tu es sûre qu'en demandant un renseignement en anglais, on remarquera ton accent.",
    o: [["Préparer ta phrase sur ton téléphone, au cas où", 0, "Préparer est raisonnable, surtout pour des mots techniques. Mais si c'est un filet de sécurité, tu attribueras la réussite au filet, et la croyance restera. (McManus et coll., 2012)"],
      ["Noter ta crainte, demander, puis comparer", 1, "Oui : comparer la prédiction et ce qui s'est vraiment passé est ce qui fait changer la croyance. (McManus et coll., 2012)"],
      ["Commencer par t'excuser pour ton anglais", 0, "Ça semble poli et désamorce la gêne. Mais tu attires l'attention sur ce que tu crains, et tu ne vérifies pas si l'autre l'aurait remarqué. (McManus et coll., 2012)"]] },
  { id: "s7", f: "remettre", ex: "cinq", s: "Un dossier administratif traîne depuis trois semaines.",
    o: [["Bloquer deux heures samedi matin dans l'agenda", 0, "Planifier est une très bonne idée, en général. Mais pour une tâche repoussée depuis trois semaines, un long créneau fait encore peur, et saute facilement. Commence par 5 minutes. (Steel, 2007)"],
      ["Lancer un minuteur de 5 minutes et commencer maintenant", 1, "Oui : 5 minutes paraissent faisables, et commencer est souvent le plus dur. Tu as le droit d'arrêter quand ça sonne. (Steel, 2007)"],
      ["Faire d'abord la liste de tous les papiers à réunir", 0, "S'organiser rassure, et une liste peut aider. Mais faire la liste devient souvent une façon de se sentir active sans toucher au dossier. Mieux : ouvrir le dossier 5 minutes. (Steel, 2007)"]] },
  { id: "s8", f: "remettre", ex: "sialors", s: "Tu te dis depuis un mois que tu vas reprendre le sport « bientôt ».",
    o: [["Décider : mardi 18 h, cours près du bureau", 1, "Oui : fixer à l'avance quand et où double presque les chances de passer à l'acte. (Gollwitzer et Sheeran, 2006)"],
      ["Prendre un abonnement pour te sentir engagée", 0, "Payer engage un peu, c'est vrai. Mais beaucoup d'abonnements restent inutilisés, car ils ne disent pas quand on y va. Mieux : un jour, une heure, un lieu. (DellaVigna et Malmendier, 2006)"],
      ["Trouver une amie qui veut s'y remettre aussi", 0, "Une partenaire aide, c'est une bonne idée. Mais sans moment fixé, vous serez deux à attendre « bientôt ». Mieux : fixer ensemble un jour et une heure. (Gollwitzer et Sheeran, 2006)"]] },
  { id: "s9", f: "gris", ex: "agenda", s: "Dimanche : pas envie de sortir, la journée te paraît terne.",
    o: [["T'accorder une journée cocooning, sans culpabiliser", 0, "Se reposer est parfois exactement ce qu'il faut. Mais quand l'élan manque, une journée entière sans rien d'agréable prévu rend souvent plus terne. Un ou deux petits plaisirs suffisent. (Ekers et coll., 2014)"],
      ["Prévoir un café dehors à 15 h, un appel à 17 h", 1, "Oui : de petites activités agréables ou qui comptent, mises à l'agenda, font souvent remonter l'humeur, même sans envie au départ. (Ekers et coll., 2014)"],
      ["Ranger un coin de l'appartement pour te sentir mieux", 0, "Ça peut donner un petit sentiment de fierté. Mais seul, sans rien d'agréable, ça fait rarement remonter l'humeur. Mieux : un plaisir et une chose qui compte. (Ekers et coll., 2014)"]] },
  { id: "s10", f: "gris", ex: "trois", s: "Le soir, tu as l'impression que rien de bien ne s'est passé aujourd'hui.",
    o: [["Noter trois choses qui se sont bien passées, et pourquoi", 1, "Oui : chercher et écrire le bon entraîne l'attention à le remarquer, et le « pourquoi » compte autant que la liste. (Seligman et coll., 2005)"],
      ["Penser à ce qui rendra demain plus agréable", 0, "Prévoir du bon pour demain est une bonne idée. Mais ça laisse intacte l'impression que ce jour-ci était vide. Mieux : trois bonnes choses d'aujourd'hui. (Seligman et coll., 2005)"],
      ["Noter un merci pour quelque chose de ta vie", 0, "La gratitude aide, c'est prouvé. Mais un merci général laisse l'attention loin de la journée. Mieux : trois moments précis d'aujourd'hui, avec leur pourquoi. (Seligman et coll., 2005)"]] },
  { id: "s11", f: "critique", ex: "amie", s: "Tu as oublié l'anniversaire d'une amie et tu te dis « je suis vraiment nulle ».",
    o: [["Lui écrire tout de suite pour t'excuser", 0, "S'excuser est juste, et il faudra le faire. Mais écrit sous la honte, le message part souvent en excuses à rallonge. D'abord te parler gentiment, puis un mot simple. (Ferrari et coll., 2019)"],
      ["Te parler comme à une amie, puis lui écrire", 1, "Oui : on est souvent plus juste avec les autres qu'avec soi. Ensuite, un message simple et un rappel pour l'an prochain. (Ferrari et coll., 2019)"],
      ["Mettre tous les anniversaires dans ton agenda", 0, "Très utile pour l'an prochain. Mais ça répare la cause, pas la pensée « je suis nulle », ni l'amie qui attend un mot. (Ferrari et coll., 2019)"]] },
  { id: "s12", f: "critique", ex: "colonnes", s: "Ton manager a dit « on en reparle » après ton rendu. Tu penses : « il trouve que c'est raté ».",
    o: [["Relire ton rendu pour repérer ce qui pourrait coincer", 0, "Relire avec un œil neuf est utile. Mais lancée par la peur, la relecture trouve des défauts partout et confirme la pensée. Mieux : trier faits et pensées d'abord. (Hofmann et coll., 2012)"],
      ["Séparer ce qu'il a dit de ce que tu en conclus", 1, "Oui : séparer les faits (« on en reparle ») de la pensée (« c'est raté ») montre d'autres explications possibles. Ensuite, une question simple. (Hofmann et coll., 2012)"],
      ["Lui demander quand il veut en parler, pour être fixée", 0, "Demander un rendez-vous est une bonne idée. Mais si c'est pour calmer l'angoisse au plus vite, la prochaine phrase vague fera le même effet. Trie d'abord, puis demande. (Rachman, 2002)"]] },
  { id: "s13", f: "tension", ex: "pause", s: "Un message de ta colocataire t'agace beaucoup. Tu as envie de répondre tout de suite.",
    o: [["Écrire ta réponse maintenant, mais l'envoyer demain", 0, "Attendre avant d'envoyer est bien vu. Mais en écrivant à chaud, tu rumines la colère et le brouillon reste agressif. Mieux : d'abord une pause, puis écrire. (Bushman, 2002)"],
      ["Faire une pause, puis répondre en « je »", 1, "Oui : quelques minutes de pause font baisser la colère, et une phrase en « je » passe mieux qu'un reproche. (Bushman, 2002)"],
      ["Raconter le message à une amie pour te défouler", 0, "En parler soulage, c'est vrai. Mais se défouler entretient souvent la colère au lieu de la calmer. Mieux : une pause, puis en parler pour trouver quoi répondre. (Bushman, 2002)"]] },
  { id: "s14", f: "tension", ex: "demande", s: "Une collègue te laisse souvent finir son travail. Tu en as assez.",
    o: [["Lui en parler, mais en minimisant pour rester gentille", 0, "Rester aimable est important. Mais si la demande est noyée (« oh, ce n'est pas grave mais… »), elle n'est pas entendue. Mieux : aimable et précise. (Speed et coll., 2018)"],
      ["Lui dire les faits, ton ressenti, puis ta demande", 1, "Oui : faits, ressenti, besoin, demande précise. Ça donne à l'autre quelque chose de clair à quoi répondre. (Speed et coll., 2018)"],
      ["Attendre la prochaine fois pour lui en parler sur le fait", 0, "Parler sur un exemple concret est un bon réflexe. Mais à chaud, ça risque de sortir en reproche. Mieux : choisir un moment calme, avec un exemple précis. (Speed et coll., 2018)"]] },
  { id: "s15", f: "sommeil", ex: "lever", s: "Ça fait 40 minutes que tu tournes dans ton lit.",
    o: [["Rester allongée et faire une respiration lente", 0, "La respiration lente aide à s'endormir, en début de nuit. Mais après 40 minutes, rester au lit éveillée apprend au corps que le lit est un lieu d'éveil. Mieux : se lever un moment. (Morin et coll., 2006)"],
      ["Te lever, lumière douce, puis revenir plus tard", 1, "Oui : le lit reste associé au sommeil. On revient quand les paupières sont lourdes. (Morin et coll., 2006)"],
      ["Te lever et lire un peu sur ta tablette", 0, "Te lever est le bon réflexe. Mais l'écran éclaire et retarde le sommeil. Mieux : un livre papier, en lumière douce. (Chang et coll., 2015)"]] },
  { id: "s16", f: "sommeil", ex: "carnet", s: "Au coucher, la liste de demain défile dans ta tête.",
    o: [["Écrire la liste de demain, avec un moment par tâche", 1, "Oui : écrire la liste de demain aide à s'endormir plus vite, surtout quand elle est précise. (Scullin et coll., 2018)"],
      ["Noter ce que tu as fait aujourd'hui, pour te rassurer", 0, "Voir ce qui est fait rassure, c'est vrai. Mais l'étude qui l'a comparé montre que c'est la liste de demain qui aide à s'endormir, pas le bilan du jour. (Scullin et coll., 2018)"],
      ["Mettre un podcast calme pour penser à autre chose", 0, "Ça peut aider à se détendre. Mais la liste reste en fond et revient dès que le son s'arrête. Mieux : la poser sur papier d'abord. (Scullin et coll., 2018)"]] },
  { id: "s17", f: "affirmer", ex: "non", s: "Une collègue te demande, encore, de la remplacer samedi. Tu as d'autres projets.",
    o: [["« Je vais voir si je peux m'arranger. »", 0, "Ça semble poli et prudent. Mais c'est un oui en suspens : elle comptera dessus, et dire non plus tard sera plus dur. (Speed et coll., 2018)"],
      ["« Pas ce samedi, mais le suivant, si tu veux. »", 0, "Très bonne réponse… si tu as vraiment envie de la remplacer le suivant. Sinon, c'est un oui déguisé pour éviter le malaise. (Speed et coll., 2018)"],
      ["« Non, ce samedi ce ne sera pas possible. »", 1, "Oui : court, poli, sans longue justification. Si elle insiste, répète la même phrase, calmement. Tu peux proposer une autre date seulement si tu en as envie. (Speed et coll., 2018)"]] },
  { id: "s18", f: "affirmer", ex: "compliment", s: "Ton amie te dit : « Ta robe te va super bien ! »",
    o: [["« Merci, ça me fait vraiment plaisir ! »", 1, "Oui : accepter simplement un compliment fait aussi plaisir à la personne qui le fait. On sous-estime souvent cet effet. (Zhao et Epley, 2021)"],
      ["« Merci ! Je l'ai trouvée dans une friperie. »", 0, "Rebondir sur la conversation est sympathique. Mais enchaîner aussitôt sur le prix ou l'origine détourne un peu le compliment. Laisse d'abord le merci exister. (Zhao et Epley, 2021)"],
      ["« Merci ! Toi aussi, tu es superbe aujourd'hui. »", 0, "Renvoyer un compliment est gentil. Mais aussitôt, ça sonne comme une façon de rendre la monnaie. Merci d'abord ; ton compliment plus tard, s'il est sincère. (Zhao et Epley, 2021)"]] },
  { id: "s19", f: "affirmer", ex: "critiquerecue", s: "En réunion, quelqu'un dit que ta proposition « ne tient pas la route ».",
    o: [["Reconnaître que ce n'est pas parfait et proposer de revoir", 0, "Être ouverte est une qualité. Mais céder avant de savoir ce qui coince, c'est accepter une critique peut-être injuste. Mieux : demander un exemple d'abord. (Speed et coll., 2018)"],
      ["Demander ce qui coince, avec un exemple précis", 1, "Oui : un exemple précis transforme une critique vague en point de travail. Tu gardes ce qui est juste, et tu défends le reste. (Speed et coll., 2018)"],
      ["Répondre calmement avec tes arguments, un par un", 0, "Argumenter calmement est souvent juste. Mais sans savoir ce qui coince, tu risques de répondre à côté. Mieux : demander d'abord un exemple. (Speed et coll., 2018)"]] },
  { id: "s20", f: "bien", ex: "liens", s: "Semaine chargée, et tu te sens un peu seule le soir.",
    o: [["Appeler ta famille en visio, un soir de la semaine", 0, "Garder le lien avec ses proches compte beaucoup. Mais ici, la solitude vient du quotidien sur place : il faut aussi des liens que tu peux voir en vrai. (Holt-Lunstad et coll., 2010)"],
      ["Proposer à une collègue un café jeudi midi", 1, "Oui : un petit rendez-vous proposé tout de suite, sur place. Les liens réguliers comptent parmi ce qui fait le plus de bien. (Holt-Lunstad et coll., 2010)"],
      ["T'inscrire à un cours le week-end pour rencontrer du monde", 0, "Excellente idée à long terme. Mais ça ne répond pas à cette semaine, et ça repousse le premier contact. Mieux : un café cette semaine, et le cours en plus. (Holt-Lunstad et coll., 2010)"]] },
  { id: "s21", f: "bien", ex: "gentil", s: "Une journée banale. Tu cherches un petit coup de boost.",
    o: [["Faire un geste gentil chaque jour de la semaine", 0, "Bonne habitude, mais l'étude a montré un effet plus net quand les gestes sont réunis sur une même journée : un par jour passe inaperçu. (Lyubomirsky, Sheldon et Schkade, 2005)"],
      ["T'offrir un café ou une fleur, juste pour toi", 0, "Se faire plaisir est légitime. Mais dépenser un peu pour quelqu'un d'autre rend en général plus heureux que dépenser pour soi. (Dunn, Aknin et Norton, 2008)"],
      ["Faire trois petits gestes gentils aujourd'hui", 1, "Oui : rendre service fait du bien à celle qui donne, surtout quand les gestes sont réunis sur une même journée. (Lyubomirsky, Sheldon et Schkade, 2005)"]] },
  { id: "s22", f: "bien", ex: "nature", s: "Samedi libre, beau temps. Tu hésites à sortir.",
    o: [["Un brunch en terrasse avec une amie", 0, "Excellent pour le moral, c'est un lien. Mais tu peux faire les deux : une balade au parc après, et tu ajoutes la nature. (White et coll., 2019)"],
      ["Un footing de 20 minutes dans ta rue", 0, "Bouger fait du bien. Mais 20 minutes en ville comptent peu pour la nature : les études parlent de deux heures par semaine dans la verdure. (White et coll., 2019)"],
      ["Une heure de balade au parc ou au bord de l'eau", 1, "Oui : environ deux heures de nature par semaine sont liées à plus de bien-être. Une heure samedi, c'est déjà la moitié. (White et coll., 2019)"]] },
];

const DELAYS = [1, 3, 7, 14, 30]; // après une bonne réponse, boîte 1 à 5 : jours avant le retour
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (k, n) => { const [y, m, d] = k.split("-").map(Number); return dayKey(new Date(y, m - 1, d + n)); };
/* Ordre des réponses : mélangé, mais stable pour une même situation dans la journée. */
function shuffled(seed, n) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const X = () => { const x = (carnet.exos ||= {}); x.c ||= {}; return x; };
const fil = (id) => FILTRES.find((f) => f[0] === id);
const exo = (id) => EXOS.find((e) => e.id === id);

/* ---------- Ma boîte à outils : 4 parties au choix, le défi du jour en dessous ---------- */
// Chaque partie a son format : guider (sos), construire sa phrase (dire), monter un escalier (oser),
// tirer un geste du jour (bien). Le défi révise les 4. Rien n'est noté. État : carnet.outils.
export const PARTS = [
  ["sos", "😕", "Ça va bof", "Un exercice guidé, 1 à 5 min", "jade"],
  ["dire", "🗣️", "Dire les choses", "Je prépare ma phrase", "hibiscus"],
  ["oser", "🪜", "Oser un pas", "Mon escalier de petits pas", "marigold"],
  ["bien", "🌻", "Me faire du bien", "Je choisis mon geste du jour", "indigo"],
];
const SOS = FILTRES.filter((f) => !["affirmer", "bien"].includes(f[0]));
const partOf = (f) => (f === "affirmer" || f === "tension" ? "dire" : f === "eviter" ? "oser" : f === "bien" ? "bien" : "sos");
const P = (id) => PARTS.find((x) => x[0] === id);
const O = () => { const o = (carnet.outils ||= {}); o.dire ||= {}; o.oser ||= { s: [] }; o.bien ||= {}; return o; };

/* Dire les choses : 4 modèles, des cases à remplir, la phrase se compose en direct. */
const DIRE = {
  demander: { l: "Demander", slots: [["f", "Les faits", "Ça fait trois fois que la réunion déborde."], ["r", "Ce que je ressens", "je suis fatiguée"], ["b", "Ce dont j'ai besoin", "partir à l'heure"], ["d", "Ma demande", "Est-ce qu'on peut finir à 18 h ?"]],
    out: (v) => v.f || v.r || v.b || v.d ? `${v.f ? v.f.replace(/\.?$/, ".") + " " : ""}${v.r ? cap(v.r) + (v.b ? " et j'ai besoin de " + v.b : "") + ". " : v.b ? "J'ai besoin de " + v.b + ". " : ""}${v.d || ""}` : "",
    tip: "Les faits sans « toujours » ni jugement. Une demande précise et faisable." },
  non: { l: "Dire non", slots: [["x", "Pour quoi, ou pour quand", "ce samedi"], ["a", "Une autre idée, seulement si j'en ai envie", "dimanche matin, oui"]],
    out: (v) => v.x ? `Non, ${v.x}, ce ne sera pas possible.${v.a ? " En revanche, " + v.a + "." : ""}` : "",
    tip: "Si on insiste : répète la même phrase, calmement. Pas besoin de te justifier." },
  critique: { l: "Une critique", slots: [["j", "Ce qui est juste dans la remarque", "le délai était court"], ["k", "Ce qui ne l'est pas", "le fond tient, les chiffres sont bons"]],
    out: (v) => `Tu peux me donner un exemple précis ?${v.j ? " Sur ce point, tu as raison : " + v.j + "." : ""}${v.k ? " En revanche, " + v.k + "." : ""}`,
    tip: "D'abord écouter jusqu'au bout et demander un exemple. Puis garder le juste, et dire le reste." },
  compliment: { l: "Un compliment", slots: [["q", "Ce que la personne a fait", "présenter le projet si clairement"]],
    out: (v) => `Pour en recevoir un : « Merci, ça me fait plaisir. »${v.q ? ` Pour en faire un : « J'ai beaucoup aimé ta façon de ${v.q}. »` : ""}`,
    tip: "Un merci suffit, sans minimiser. Un compliment précis touche plus qu'un « c'est bien »." },
};
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/* Me faire du bien : 8 gestes, 3 cartes face cachée tirées chaque jour. */
/* Geste, ce qu'on fait, ce que dit la recherche (reformulé, sources dans tools/guides-sources.md). */
const BIEN = [
  ["👯", "Proposer un café", "Envoyer tout de suite « Un café cette semaine ? » à quelqu'un.", "Les liens réguliers comptent parmi ce qui pèse le plus sur la santé et le bien-être, autant que d'autres habitudes bien connues. (Holt-Lunstad et coll., 2010, 148 études)"],
  ["🤝", "Cinq gestes gentils", "Un café offert, un coup de main, un merci : cinq petits gestes dans la même journée.", "Réunir cinq gestes gentils dans une seule journée faisait plus de bien que les étaler sur la semaine. (Lyubomirsky, Sheldon et Schkade, 2005)"],
  ["🌳", "Une heure de nature", "Un parc, des berges ou un jardin, une heure aujourd'hui.", "Environ deux heures de nature par semaine, en une ou plusieurs fois, vont avec plus de bien-être. (White et coll., 2019, 20 000 personnes)"],
  ["💌", "Le message merci", "Écrire à quelqu'un, concrètement, ce qu'il t'a apporté, et l'envoyer.", "Écrire puis remettre un remerciement rendait plus heureux, avec un effet encore visible un mois après. (Seligman et coll., 2005)"],
  ["✨", "Trois bonnes choses", "Ce soir, noter trois moments qui se sont bien passés, et pourquoi.", "Le faire chaque soir pendant une semaine améliorait le bien-être, encore six mois plus tard. (Seligman et coll., 2005)"],
  ["📅", "Un plaisir à l'agenda", "Choisir une petite activité agréable et lui donner une heure précise.", "Planifier un plaisir, sans attendre d'en avoir envie, améliore l'humeur : l'envie vient souvent en faisant. (Mazzucchelli et coll., 2010)"],
  ["🔭", "Mon meilleur futur", "Écrire 10 minutes la vie que tu aurais dans quelques années si tout se passait bien.", "Écrire sur son « meilleur futur possible » rend un peu plus optimiste et de meilleure humeur. (Carrillo et coll., 2019, méta-analyse)"],
  ["🎁", "Un compliment précis", "Dire à quelqu'un ce que tu as aimé dans ce qu'il a fait, précisément.", "On sous-estime le plaisir qu'un compliment fait à l'autre, et on surestime sa gêne. (Zhao et Epley, 2021)"],
];
const bienFlip = new Set();

let part = null;                 // partie ouverte
let sosF = null, sosK = 0, sosStep = 0; // sos : filtre, quelle fiche, quelle étape
/** Ouvre 🆘 sur un problème (lien depuis Dormir › Pensées du soir). */
export function openSos(f) { part = "sos"; sosF = f; sosK = 0; sosStep = 0; }
let direSeg = "demander";
let train = null;                // entraînement sur un thème : { f, q: [ids], i }
let pick = null;                 // réponse choisie pour la situation en cours

/* Un outil utilisé pour de vrai valide le défi du jour (sans compter la situation comme réussie :
   elle reste dans la révision espacée). */
function validate(by) {
  const x = X(), t = today();
  if (x.vd === t) return false;
  x.vd = t; x.vb = by; save();
  return true;
}
const direDone = (seg, v) => DIRE[seg].slots.every(([k, , ], i) => (seg === "non" && i > 0) || (v[k] || "").trim());

export function renderOutils() {
  return `
  <section class="bous outils" id="bous-outils" aria-label="Ma boîte à outils">
    <p class="otabs__q">De quoi as-tu besoin ?</p>
    <div class="otiles">${PARTS.map(([id, e, l, sub, tone]) => `
      <button class="otile otile--${tone}" data-opart="${id}" aria-expanded="${part === id}"><span class="otile__e" aria-hidden="true">${e}</span><b>${l}</b><small>${sub}</small></button>`).join("")}
    </div>
    ${part ? `<div class="opanel opanel--${P(part)[4]}" id="opanel">${{ sos: renderSos, dire: renderDire, oser: renderOser, bien: renderBien }[part]()}</div>` : ""}
  </section>`;
}

/* Les fiches d'un problème : d'abord celles qui lui sont propres (f[0]), pour que deux problèmes
   différents n'ouvrent jamais la même première fiche. */
const sosList = (f) => (f ? EXOS.filter((e) => e.f.includes(f)).sort((a, b) => (a.f[0] === f ? 0 : 1) - (b.f[0] === f ? 0 : 1)) : []);
function renderSos() {
  const list = sosList(sosF);
  const e = list.length ? list[sosK % list.length] : null;
  return `
    <h4 class="opanel__h">😕 Ça va bof</h4>
    <div class="ochips" role="group" aria-label="Ce qui se passe">${SOS.map(([id, em, l]) => `<button class="ochip" data-sosf="${id}" aria-pressed="${id === sosF}">${em} ${l}</button>`).join("")}</div>
    ${!e ? `<p class="opanel__hint">Touche ce qui se passe : un exercice s'ouvre, étape par étape.</p>` : sosStep < e.s.length ? `
    <div class="xbig xq--${fil(sosF)[3]}">
      <div class="xprog">${e.s.map((_, i) => `<i class="${i <= sosStep ? "on" : ""}"></i>`).join("")}</div>
      <p class="xbig__n">${e.e} ${e.t} · étape ${sosStep + 1} sur ${e.s.length} · ⏱ ${e.dur}</p>
      <p class="xbig__s" aria-live="polite">${e.s[sosStep]}</p>
      <button class="xgo xgo--train" data-sosnext>${sosStep + 1 < e.s.length ? "Étape suivante ›" : "C'est fait ✓"}</button>
    </div>
    ${list.length > 1 ? `<button class="xgo xgo--line" data-sosother>↻ Une autre idée pour « ${fil(sosF)[2].toLowerCase()} »</button>` : ""}`
    : `<div class="xbig xq--${fil(sosF)[3]}"><p class="xbig__s">Bravo, c'est fait. 🌿</p>
      <button class="xgo xgo--train" data-xtrain="${sosF}">🎯 M'entraîner sur ce thème</button></div>
      <button class="xgo xgo--line" data-sosother>↻ Un autre exercice</button>`}`;
}

function renderDire() {
  const m = DIRE[direSeg], v = O().dire[direSeg] || {};
  const out = m.out(v);
  return `
    <h4 class="opanel__h">🗣️ Dire les choses</h4>
    <div class="ochips ochips--2" role="group" aria-label="Situation">${Object.entries(DIRE).map(([k, d]) => `<button class="ochip" data-direseg="${k}" aria-pressed="${k === direSeg}">${d.l}</button>`).join("")}</div>
    ${m.slots.map(([k, l, ph], i) => `
    <label class="oslot"><b>${m.slots.length > 1 ? i + 1 + " · " : ""}${l}</b><input class="bous__in" data-dire="${k}" maxlength="160" value="${esc(v[k] || "")}" placeholder="Ex. : ${esc(ph)}"></label>`).join("")}
    <p class="opanel__hint">${m.tip}</p>
    <div class="oout" id="dire-out" aria-live="polite">${out ? `« ${esc(out)} »` : "Ta phrase s'écrit ici."}</div>
    <div class="odbtns">${"speechSynthesis" in window ? `<button class="xgo" data-dsay>🔊 Écouter</button>` : ""}<button class="xgo xgo--line" data-dcopy>📋 Copier</button></div>
    <p class="bous__saved">Enregistré sur ce téléphone ✓</p>`;
}

const OSER_PH = ["Regarder le site", "Écrire pour poser une question", "Aller voir le lieu, sans entrer", "Faire une séance d'essai", "M'inscrire"];
function renderOser() {
  const o = O().oser, cur = [0, 1, 2, 3, 4].findIndex((i) => !(o.s[i] || {}).c);
  return `
    <h4 class="opanel__h">🪜 Oser un pas</h4>
    <label class="oslot"><b>J'aimerais oser</b><input class="bous__in" data-oser="g" maxlength="120" value="${esc(o.g || "")}" placeholder="Ex. : aller seule à un atelier de théâtre"></label>
    <p class="opanel__hint">Cinq marches, de la plus facile (en bas) à la plus dure (en haut). Coche quand c'est fait.</p>
    <ol class="ostairs">${[4, 3, 2, 1, 0].map((i) => { const x = o.s[i] || {}; return `
      <li class="ostep${x.c ? " is-done" : ""}${i === (cur < 0 ? 5 : cur) ? " is-now" : ""}" style="margin-right:${i * 6}px">
        <input type="checkbox" data-oserc="${i}" ${x.c ? "checked" : ""} aria-label="Marche ${i + 1} faite">
        <input class="ostep__t" data-osert="${i}" maxlength="100" value="${esc(x.t || "")}" placeholder="${i + 1}. ${OSER_PH[i]}">
      </li>`; }).join("")}</ol>
    ${cur < 0 ? `<p class="oout">Les cinq marches sont faites. 🌿</p>` : `
    <div class="opred">
      <label><b>Avant la marche ${cur + 1}, je crains</b><input class="bous__in" data-oserp="${cur}" maxlength="140" value="${esc((o.s[cur] || {}).p || "")}" placeholder="Ex. : qu'on trouve ma question bête"></label>
      <label><b>Après : il s'est passé</b><input class="bous__in" data-oserr="${cur}" maxlength="140" value="${esc((o.s[cur] || {}).r || "")}" placeholder="Ex. : réponse en une heure, très gentille"></label>
    </div>`}
    <p class="bous__saved">Enregistré sur ce téléphone ✓</p>`;
}

const today = () => dayKey(new Date());
function dealt() {
  const seed = today();
  return shuffled("bien" + seed, BIEN.length).slice(0, 3);
}
function bienCard(n, chosen) {
  const [e, t, d, r] = BIEN[n];
  // Le bouton de choix est DANS la carte, en bas de chaque face ; il ne retourne pas la carte.
  const pick = chosen ? "" : `<button class="xgo obc__pick" data-bien="${n}">✓ Je choisis celui-ci</button>`;
  return `<div class="obc${bienFlip.has(n) ? " is-flipped" : ""}${chosen ? " is-chosen" : ""}">
    <div class="obc__in" data-bienflip="${n}" role="button" tabindex="0" aria-label="Retourner la carte ${esc(t)}">
      <div class="obc__f"><span class="obc__e">${e}</span><strong class="obc__t">${t}</strong><span class="obc__d">${d}</span><span class="obc__turn">🔬 Pourquoi ça marche ↻</span>${pick}</div>
      <div class="obc__b"><strong class="obc__t">🔬 Ce que dit la recherche</strong><span class="obc__d">${r}</span><span class="obc__turn">↻ Retour</span>${pick}</div>
    </div></div>`;
}
function renderBien() {
  // Seul « Je choisis celui-ci » (v: 2) fixe le geste du jour : un état venu de l'ancienne version ne compte pas.
  const b = O().bien, k = b.d === today() && b.v === 2 ? b.k : null;
  if (k == null) return `
    <h4 class="opanel__h">🌻 Me faire du bien</h4>
    <ol class="osteps3"><li>Lis</li><li>Retourne</li><li>Choisis</li></ol>
    ${dealt().map((n) => `<div class="obc__wrap">${bienCard(n)}</div>`).join("")}`;
  return `
    <h4 class="opanel__h">🌻 Mon geste du jour</h4>
    ${bienCard(k, true)}
    ${b.ok === 1 ? `<p class="obc__st">🙌 Je l'ai fait. Bravo ! 🌿</p>` : b.ok === 0 ? `<p class="obc__st">Pas aujourd'hui, ce n'est pas grave.</p>` : `
    <p class="obc__todo">👉 À faire aujourd'hui</p>
    <div class="odbtns"><button class="xgo" data-bienok="1">🙌 Je l'ai fait</button><button class="xgo xgo--line" data-bienok="0">Pas aujourd'hui</button></div>
    <button class="obc__chg" data-bienchg>↺ Changer de geste</button>`}`;
}

/* ---------- Le défi du jour ---------- */
function todayQueue() {
  const x = X(), t = today();
  if (x.d === t && Array.isArray(x.q) && x.q.length) return x;
  x.n = 1;
  return fillQueue(x, t);
}
/* Trois situations : à revoir aujourd'hui d'abord, puis jamais vues. Celles déjà répondues aujourd'hui
   ont leur prochaine date dans le futur : elles ne reviennent pas, la révision espacée reste juste. */
function fillQueue(x, t) {
  // À revoir aujourd'hui (date dépassée) en premier, puis jamais vues ; parties mélangées.
  const due = SCENES.filter((s) => x.c[s.id] && x.c[s.id][1] <= t).sort((a, b) => (x.c[a.id][1] < x.c[b.id][1] ? -1 : 1));
  const fresh = SCENES.filter((s) => !x.c[s.id]);
  const q = [], seen = new Set();
  for (const s of [...due, ...fresh]) { if (q.length >= 3) break; if (!seen.has(partOf(s.f))) { q.push(s.id); seen.add(partOf(s.f)); } }
  for (const s of [...due, ...fresh]) { if (q.length >= 3) break; if (!q.includes(s.id)) q.push(s.id); }
  x.d = t; x.q = q; x.i = 0;
  save();
  return x;
}
function hasMore() {
  const x = X(), t = today();
  return SCENES.some((s) => !x.c[s.id] || x.c[s.id][1] <= t);
}
function startTrain(f) {
  const x = X(), t = today();
  const rank = (s) => (!x.c[s.id] ? 1 : x.c[s.id][1] <= t ? 0 : 2);
  // On évite de reproposer les situations déjà vues aujourd'hui dans le défi.
  const seenToday = x.d === t && Array.isArray(x.q) ? x.q.slice(0, (x.i || 0) + 1) : [];
  const all = SCENES.filter((s) => s.f === f).sort((a, b) => rank(a) - rank(b));
  const fresh = all.filter((s) => !seenToday.includes(s.id));
  train = { f, q: (fresh.length ? fresh : all).map((s) => s.id), i: 0 };
  pick = null;
}
export function renderDefi() {
  const x = train || todayQueue(), X0 = X();
  const vby = X0.vd === today() && P(X0.vb);
  const vban = vby && !train ? `<div class="xvalid">✓ Défi du jour validé par ${vby[1]} ${vby[2]}. Bravo ! 🌿${x.q.length && x.i < x.q.length ? "<small>Les situations restent là si tu veux t'entraîner.</small>" : ""}</div>` : "";
  const head = vban + (train ? `<div class="xtrain"><span>${fil(train.f)[1]} Entraînement : ${fil(train.f)[2]}</span><button class="xlink" data-xback>Défi du jour ›</button></div>` : "");
  if (!x.q.length || x.i >= x.q.length) {
    // « Un autre défi » : jusqu'à 3 défis par jour, s'il reste des situations à voir.
    const more = !train && x.q.length && (x.n || 1) < 3 && hasMore();
    const msg = train ? "Entraînement terminé. 🌿 Ces situations reviendront quand il sera temps de les revoir."
      : !x.q.length ? "Tu as vu toutes les situations. Elles reviendront au fil des jours."
      : more ? "Défi terminé. 🌿" : "Défi du jour terminé. 🌿 À demain !";
    return `<section class="bous" id="bous-defi"><h4 class="opanel__h xdefi__h">🎯 Le défi du jour</h4>${head}${vby && !train && !more ? "" : `<div class="xq xq--done"><p class="xq__s">${msg}</p></div>`}${more ? `<div class="xnext"><button class="xgo" data-xmore>🎯 Un autre défi</button></div>` : ""}</section>`;
  }
  const s = SCENES.find((y) => y.id === x.q[x.i]);
  const pt = P(partOf(s.f));
  const best = s.o.find((o) => o[1]);
  const order = shuffled(s.id + today(), s.o.length);
  return `
  <section class="bous" id="bous-defi" aria-label="Le défi du jour"><h4 class="opanel__h xdefi__h">🎯 Le défi du jour</h4>
    ${head}
    <p class="xq__count"><span class="xq__theme xq__theme--${pt[4]}">${pt[1]} ${pt[2]}</span><span>${x.i + 1} sur ${x.q.length}</span></p>
    <div class="xq xq--${pt[4]}"><p class="xq__s">${s.s}</p></div>
    <div class="xopts">${order.map((k) => { const [t, ok] = s.o[k];
      const cls = pick === null ? "" : k === pick ? (ok ? " is-ok" : " is-pick") : ok ? " is-best" : " is-dim";
      return `<button class="xopt${cls}" data-xopt="${k}" ${pick !== null ? "disabled" : ""}>${t}</button>`; }).join("")}</div>
    ${pick === null ? "" : `
      <div class="xfb${s.o[pick][1] ? " xfb--ok" : ""}" aria-live="polite"><strong>${s.o[pick][1] ? "✓ Bon choix pour ce moment-là." : "Pas idéal ici, même si ça semble juste."}</strong>${s.o[pick][2]}</div>
      ${s.o[pick][1] ? "" : `<div class="xfb xfb--ok"><strong>Le meilleur choix ici : ${best[0]}</strong>${best[2]}</div>`}
      <div class="xnext"><button class="xlink" data-xsee="${s.id}">Voir l'outil ${pt[1]}</button><button class="xgo" data-xsuiv>${x.i + 1 < x.q.length ? "Suivante ›" : "Terminer ✓"}</button></div>`}
  </section>`;
}

function rr(root, id, html, focus) {
  const el = root.querySelector(`#${id}`);
  if (el) el.outerHTML = html;
  const t = focus && root.querySelector(focus);
  if (t) t.scrollIntoView({ block: "nearest" });
}
const reOutils = (root, focus) => rr(root, "bous-outils", renderOutils(), focus);
const reDefi = (root, focus) => rr(root, "bous-defi", renderDefi(), focus);

function openFor(scene) {
  const p = partOf(scene.f);
  part = p; pick = null;
  if (p === "sos") { sosF = scene.f; const l = sosList(scene.f); sosK = Math.max(0, l.findIndex((e) => e.id === scene.ex)); sosStep = 0; }
  if (p === "dire") direSeg = { non: "non", compliment: "compliment", critiquerecue: "critique" }[scene.ex] || "demander";
}

export function onExoClick(e, root) {
  const t = e.target;
  const op = t.closest("[data-opart]");
  if (op) { part = part === op.dataset.opart ? null : op.dataset.opart; reOutils(root, part && "#opanel"); return true; }
  const sf = t.closest("[data-sosf]");
  if (sf) { sosF = sosF === sf.dataset.sosf ? null : sf.dataset.sosf; sosK = 0; sosStep = 0; reOutils(root); return true; }
  if (t.closest("[data-sosnext]")) {
    sosStep += 1;
    const e = sosList(sosF)[sosK % sosList(sosF).length];
    const v = e && sosStep >= e.s.length && validate("sos");
    reOutils(root); if (v) reDefi(root);
    return true;
  }
  if (t.closest("[data-sosother]")) { sosK += 1; sosStep = 0; reOutils(root); return true; }
  const ds = t.closest("[data-direseg]");
  if (ds) { direSeg = ds.dataset.direseg; reOutils(root); return true; }
  if (t.closest("[data-dsay]")) {
    const txt = DIRE[direSeg].out(O().dire[direSeg] || {});
    if (txt) { const u = new SpeechSynthesisUtterance(txt); u.lang = "fr-FR"; speechSynthesis.cancel(); speechSynthesis.speak(u); }
    return true;
  }
  if (t.closest("[data-dcopy]")) {
    const txt = DIRE[direSeg].out(O().dire[direSeg] || {});
    if (txt) copyText(txt, "Phrase copiée ✓");
    return true;
  }
  if (t.closest("[data-bienchg]")) { const b = O().bien; delete b.k; delete b.ok; b.d = ""; save(); reOutils(root); return true; }
  const bc = t.closest("[data-bien]");
  if (bc) { const b = O().bien; b.d = today(); b.k = Number(bc.dataset.bien); b.v = 2; delete b.ok; save(); reOutils(root); return true; }
  const bf = t.closest("[data-bienflip]");
  if (bf) { const n = Number(bf.dataset.bienflip); bienFlip.has(n) ? bienFlip.delete(n) : bienFlip.add(n); bf.parentElement.classList.toggle("is-flipped", bienFlip.has(n)); return true; }
  const bo = t.closest("[data-bienok]");
  if (bo) { O().bien.ok = Number(bo.dataset.bienok); save(); const v = O().bien.ok === 1 && validate("bien"); reOutils(root); if (v) reDefi(root); return true; }
  const tr = t.closest("[data-xtrain]");
  if (tr) { startTrain(tr.dataset.xtrain); reDefi(root, "#bous-defi"); return true; }
  if (t.closest("[data-xback]")) { train = null; pick = null; reDefi(root, "#bous-defi"); return true; }
  const opt = t.closest("[data-xopt]");
  if (opt && pick === null) {
    const x = X(), q = train || todayQueue(), s = SCENES.find((y) => y.id === q.q[q.i]);
    pick = Number(opt.dataset.xopt);
    const box = s.o[pick][1] ? Math.min(5, ((x.c[s.id] || [0])[0] || 0) + 1) : 1;
    x.c[s.id] = [box, addDays(today(), s.o[pick][1] ? DELAYS[box - 1] : 1)];
    save();
    reDefi(root);
    return true;
  }
  if (t.closest("[data-xmore]")) {
    const x = X();
    if ((x.n || 1) < 3 && hasMore()) { x.n = (x.n || 1) + 1; fillQueue(x, today()); }
    pick = null;
    reDefi(root, "#bous-defi");
    return true;
  }
  if (t.closest("[data-xsuiv]")) {
    if (train) train.i += 1; else { X().i += 1; save(); }
    pick = null;
    reDefi(root, "#bous-defi");
    return true;
  }
  const see = t.closest("[data-xsee]");
  if (see) { openFor(SCENES.find((y) => y.id === see.dataset.xsee)); reOutils(root, "#opanel"); return true; }
  return false;
}

/** Saisie dans Dire les choses et Oser un pas : enregistrée à chaque lettre. */
export function onOutilsInput(e, root) {
  const t = e.target, o = O();
  if (t.dataset.dire) {
    (o.dire[direSeg] ||= {})[t.dataset.dire] = t.value.slice(0, 160);
    save();
    const out = DIRE[direSeg].out(o.dire[direSeg]);
    const el = root.querySelector("#dire-out"); if (el) el.textContent = out ? `« ${out} »` : "Ta phrase s'écrit ici.";
    if (direDone(direSeg, o.dire[direSeg]) && validate("dire")) reDefi(root);
    return true;
  }
  const k = ["osert", "oserp", "oserr"].find((a) => a in t.dataset);
  if (t.dataset.oser === "g") { o.oser.g = t.value.slice(0, 120); save(); return true; }
  if (k) { const i = Number(t.dataset[k]); (o.oser.s[i] ||= {})[{ osert: "t", oserp: "p", oserr: "r" }[k]] = t.value.slice(0, 140); save(); return true; }
  return false;
}
export function onOutilsChange(e, root) {
  const t = e.target;
  if (!("oserc" in t.dataset)) return false;
  const o = O(), i = Number(t.dataset.oserc);
  (o.oser.s[i] ||= {}).c = t.checked;
  save();
  const v = t.checked && validate("oser");
  reOutils(root); if (v) reDefi(root);
  return true;
}
export const exoIds = { scenes: SCENES.map((s) => s.id) };

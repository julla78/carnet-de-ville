# Journal des mises à jour

## 19 décembre 2026 (v2.64.0 : bons plans en chemin dans les balades)
- Demande de Julie : croiser les restos et cafés du guide avec les balades (ex. Shu Jiao Fu Zhou à Chinatown).
- Chaque fiche de balade a un bloc « Bons plans en chemin » : fiches restos, cafés et bars du guide à moins de 200 m du tracé, hors pauses et étapes, pin à plus de 50 m (100 m au-delà de 60 m du tracé) d'une zone ; 6 au plus, cœurs, Sélection gourmande et Bons plans new-yorkais d'abord ; étape la plus proche et minutes depuis le tracé. Shu Jiao Fu Zhou (r347) ajouté d'office aux balades de Chinatown (w09, w105 ; déjà sur w10 et w41). 99 bons plans sur 34 balades (tools/walks_bonsplans.json, champ goodies).
- Organisation des pages Balades et visiteurs : reprise par la future page visiteurs (autre chantier).

## 19 décembre 2026 (v2.63.2 : lieux fermés et niveaux de sécurité Voyage)
- Demande de Julie : faire tout de suite les deux contrôles de la mise à jour bimensuelle.
- Fermetures : listes mensuelles WhatNow de janvier à décembre 2026 (dont « 10 Beloved New York Restaurants That Closed Their Doors in 2026 », 17 déc.) croisées avec toutes les fiches, les balades et les pauses : aucune fiche concernée (Dinosaur Bar-B-Que fermé à Brooklyn en mai, celui de Harlem est ouvert). Statut Google Maps relu le 19 déc. pour 544 fiches et 82 pauses de balade : aucune fiche fermée définitivement ; Kimberly Spa (r689) toujours « fermé temporairement » (déjà signalé).
- Pauses remplacées (fermeture prouvée par deux sources datées) : w26 New Leaf Restaurant (fermé le 28 déc. 2014, DNAinfo ; remplacé par The Bonnefont dans la même maison, Patch du 23 févr. 2023, ouvert sur Google Maps le 19 déc. 2026) ; w91 Egger's Ice Cream Parlor de Historic Richmond Town (bail terminé le 30 sept. 2024, SILive ; absent des adresses du site officiel le 19 déc. 2026 ; « Permanently closed » sur Google Maps) → Main Street Coffee, 3728 Richmond Rd, à 85 m, loin de toute zone.
- Voyage : niveaux du Département d'État revérifiés le 19 déc. 2026 (liste complète et flux RSS) : aucun changement depuis le relevé du matin.
- Reprise de la vérification des lieux au prochain passage : listes WhatNow de décembre 2026 (publiée fin décembre) et janvier 2027 ; Kimberly Spa (r689).

## 19 décembre 2026 (v2.57.0 : nouveaux quartiers, Bed-Stuy complétée, brownstones)
- Demande de Julie : compléter Bed-Stuy, un café au Museum Mile, vérifier que tous les quartiers beaux et sûrs de New York sont couverts, dire où sont les plus beaux brownstones dans des zones sûres.
- w52 « Bed-Stuy et Stuyvesant Heights, rue par rue » : 6 étapes (Jefferson, Hancock, Halsey, Macon et sa bibliothèque Carnegie, MacDonough, Decatur), 1 h, toujours « sûre de jour ». w80 : étape Brooklyn Botanic Garden. w01 : pause Chalsty's Cafe (Amy's Bread) au Museum of the City of New York.
- Nouvelles balades « Le vrai New York » : w88 Sheepshead Bay et Manhattan Beach, w89 Richmond Hill (Queens victorien), w90 Jardin botanique de New York (Bronx), w91 Historic Richmond Town (Staten Island), chacune avec un café (Roll N Roaster, Roast & Co, Pine Tree Café, Egger's).
- Écartés pour la sécurité (zones à moins de 300 m ou chemin depuis le métro) : Inwood, Belmont/Arthur Avenue, Crown Heights nord, Strivers' Row et Hamilton Terrace (proches d'une zone). Woodlawn reporté (points du cimetière non localisés).
- Encadré « Où voir les plus beaux brownstones » en haut de la rubrique Balades : 15 secteurs de Manhattan et Brooklyn, rues précises, chacun relié à sa balade ; chaque tronçon recalculé sur le réseau des rues, aucun à moins de 500 m d’une zone, sauf Mount Morris Park West (370 m) ; Harlem et Bed-Stuy restent marqués « de jour ». FAQ « Choisir une balade » complétée.

## 19 décembre 2026 (v2.48.0 : balades tracées rue par rue, pauses selon l'heure)
- Demande de Julie (appel) : un itinéraire clairement tracé sur la carte avec les arrêts marqués ; des adresses sans doublons qui valent le coup, ses cœurs d'abord, choisies selon le moment du passage ; des balades intéressantes aussi pour des gens de passage.
- Tracés : plus court chemin piéton réel (Overture Maps du 16 déc. 2026) entre les étapes, sans aucun tronçon à moins de 25 m d'une zone de js/zones.js ; chemin depuis la station du départ (79 balades). Stocké dans tools/walks_routes.json (polyline), affiché en trait plein, métro en pointillé. Durée de marche recalculée sur le tracé.
- Pauses : tools/walks_pauses.json, une adresse par moment (☕ matin, 🍽 midi, 🍰 goûter, 🍷 soir), placée dans la liste après l'étape devant laquelle on passe ; aucune adresse deux fois dans le guide, aucune qui soit déjà une étape ; pas de pause du soir sur les balades « sûres de jour ». 168 pauses : 15 cœurs, 87 fiches du guide, les cafés relevés le 10 déc., 35 adresses reconnues ajoutées (ouvertes dans Overture Maps du 16 déc.). Écartés : Devoción (spot à influenceurs), The Townhouse Cafe pour w01 (chemin par Carver Houses), Americano Cafe (pas près du ferry), Sylvia's et Barney Greengrass (au bord d'une zone).
- Données corrigées : étape 1 de w21 (placée à la 116e au lieu de Lenox entre 122e et 123e), Hell Gate Bridge de w58 (point inaccessible). Descriptions : phrases « Pause … chez … » retirées (les pauses sont dans la liste), Barney Greengrass et Herbert Von King Park retirés des textes de w14 et w52.
- FAQ : « Suivre une balade sur sa carte ? », illustrée.
- Julie garde toutes les balades et veut deux familles : « Le vrai New York » (72, authentique, pour qui connaît déjà la ville) et « Première visite » (20, incontournables et décors de films : w01 w06 w07 w11 w15 w16 w17 w18 w65 w84 w101-w110). Bouton en haut de la rubrique Balades (champ audience, tools/walks_extra.json), FAQ « Choisir une balade ». Fort Tryon (w26) passe à 1 h (23 min de marche réelle).

## 19 décembre 2026 (v2.47.0 : rubrique Hip-hop & R&B)
- Demande de Julie (oral) : sorties hip-hop, R&B et danse hip-hop, d'abord pour danser elle-même, aussi pour voir danser (battles, jams) et pour des amis danseurs de passage ; cours adultes dans le budget cours (300 $/mois) et ses créneaux.
- Nouvelle rubrique « Hip-hop & R&B » (famille Sortir, tag du même nom) : r1001-r1007 (Brooklyn Bowl, Lot45, Xanadu Roller Arts, Mark Morris Dance Center, Peridance, Broadway Dance Center, Steps on Broadway) + 4 fiches existantes taguées (Ailey Extension complétée avec ses cours de hip-hop, S.O.B.'s, Cafe Erzulie, Amateur Night à l'Apollo).
- Agenda : e301-e306 (happy hours dansants de S.O.B.'s, Everyday People, Soul Summit, First Saturdays du Brooklyn Museum, Red Bull Dance Your Style, battles Motion/Matter et Street Dance Takeover).
- Sécurité : adresses testées contre js/zones.js (aucune zone à moins de 300 m, sauf Fort Greene Park : conseil d'accès par DeKalb Ave) et trajet à pied depuis chaque station proche calculé sur le réseau des rues (méthode de notes/acces-sur-2026-12-19) : aucun ne traverse ni ne frôle une zone. Écarté : cours de hip-hop du Harlem Oval (Central Park nord).
- Cœurs d'office : Xanadu (Grown Folks Adult Skate) et Mark Morris Dance Center.
- Niveau (Julie) : amatrice intermédiaire, sans compétition : pas de cours pour débutantes ; cours intermédiaires, débutant avancé et Open seulement.
- Script : tools/hiphop_2026_12_19.py (relançable, avant build.py).

## 19 décembre 2026 (v2.44.1 : Harlemite, le péruvien de Lenox Ave)
- Demande de Julie : le restaurant sud-américain près de 125th St, avec brunch, tables dehors et patio. Identifié : Harlemite Peruvian Cuisine (231 Lenox Ave), jardin caché à l'arrière, tables sur le perron. Cœur au départ. Drapeau Pérou ajouté.
- Accès : même point que Sottocasa, métro 2/3 à 125th St par Lenox Ave, sans zone.
- Script : tools/coeurs_2026_12_19d.py (relançable, avant build.py).

## 19 décembre 2026 (v2.44.0 : Harlem, jazz gratuit, gospel et diners, avec cœur au départ)
- Demandes de Julie (appel) : Sugar Monk, Red Rooster, deux italiens de Harlem, Harlem Shake, Dinosaur Bar-B-Que, des jazz gratuits, du gospel bien accueilli et de bonne qualité musicale, des diners au vrai décor et des cafés originaux (Ellen's Stardust Diner demandé nommément). Tous reçoivent le marqueur « Perle cachée » (cœur proposé une fois).
- Sugar Monk (r036) complété : jazz le mardi sans entrée obligatoire (don suggéré), accès conseillé.
- r978-r993 : Red Rooster, Sottocasa Harlem, Harlem Shake, Dinosaur Bar-B-Que, The Ear Inn, Mona's, 11th St. Bar, Bar Bayeux, American Legion Post 398, Convent Avenue Baptist Church, Ellen's Stardust Diner, Tom's Restaurant, Mike's Coffee Shop, Joe Junior, Old John's Luncheonette, Brooklyn Farmacy & Soda Fountain.
- Gospel : taille indiquée en tête de « En bref » (Mount Neboh, Greater Refuge Temple, Bethel, Brooklyn Tabernacle, Convent Avenue).
- Accès : graphe piéton Overture + stations MTA, plus court chemin depuis chaque station proche (moins de 25 m d'une zone = traverse). Encadré « comment y aller » sur Sugar Monk, Red Rooster, Post 398, Convent Avenue.
- Écartés : Pastitalia (fermé), Mount Zion AME et First Corinthian (accès par une zone), Jackson Hole Astoria (1,5 km du métro par une zone), Room 623 (payant). Campus Columbia, City College et NYU déjà présents (r713-r715), accès sûrs.
- Script : tools/coeurs_2026_12_19c.py (relançable, avant build.py).

## 19 décembre 2026 (v2.43.0 : accès sûrs à tous les lieux)
- Consigne de Julie : aucun trajet à pied qui traverse une zone à éviter, sur toutes les fiches, balades et événements.
- Contrôle : plus court chemin piéton réel (plan Overture Maps / OpenStreetMap du 16 déc. 2026) depuis les stations de métro (MTA) jusqu'à chaque adresse, comparé aux zones de js/zones.js (dedans ou à moins de 25 m = traverse, 25-50 m = frôle). Rapport validé par Julie le 19 déc.
- Retirées (dans une zone) : Musette Wine Bar (r038), Canaan Baptist Church (r316), Maysles Documentary Center (r407), Shakespeare Forum (r524) ; magasin CVS de Lenox Ave retiré de r161.
- Au bord d'une zone, gardées de jour (« taxi le soir ») : r004, r011, r095, r315, r343, r344, r436, r571, r733.
- 65 fiches reçoivent un « access » (station et rues à prendre, station à éviter) ; quand la marche depuis 103 St traverse une zone, la fiche n'annonce plus « à pied » mais un trajet par la ligne 6 (champ trip, walk103 vidé). Script : tools/acces_2026_12_19.py + tools/acces_2026_12_19.json (relançable, avant build.py ; ne remplace pas les « access » écrits à la main).
- Balades retirées : w02, w03, w04, w22. Étapes retirées : Barney Greengrass (w14), Herbert Von King Park (w52). Départ de w01 par 110 St (2/3) ; retour de w26 par 190 St ou le bus M4.
- Événements : conseil d'accès ajouté à e007, e022, e032, e104, e106.

## 19 décembre 2026 (v2.41.0 : plus de perles à part, des cœurs)
- Demande de Julie : les perles ne doivent pas être une catégorie à part ; un seul geste personnel, le cœur.
- Les 39 lieux tagués « Perle cachée » (PR #70 et #71) arrivent en favoris d'office au premier lancement de la v2.41, une seule fois par lieu (liste heartsOffered du carnet) : les cœurs déjà posés ne sont pas touchés, un cœur retiré ne revient jamais, même après import d'une ancienne sauvegarde.
- Le tag « Perle cachée » reste dans les données comme marqueur interne (store.js PRE_FAV) : il n'est plus affiché ni cherché. Toute nouvelle fiche taguée ainsi sera proposée en cœur une fois.
- FAQ « Garder un lieu pour plus tard ? » complétée.
- Julie (pour tester) : 26 fiches existantes de plus reçoivent le marqueur (tools/coeurs_2026_12_19.py, liste LOT_3). Elle demandera plus tard de les retirer : carnet.heartsAuto garde les cœurs posés d'office et jamais touchés depuis ; withdrawHearts(ids) (store.js) les retire sans toucher à ceux touchés à la main.
- Consigne de sécurité de Julie (aucun risque sur le chemin) : trajet à pied depuis la station de métro la plus proche (stations MTA, jeu MTAPI) testé contre les zones (ligne droite + deux trajets en L, un point tous les 10 m, zoneAt à 150 m). Décision de Julie : tous les lieux gardent leur cœur de départ (65), et chaque fiche dont l'accès frôle une zone reçoit un champ « access » affiché en haut de la fiche (« ⚠ Attention, zone à éviter : comment y aller » : rues à éviter, station et chemin conseillés, taxi le soir) et un badge « ⚠ Chemin à lire » : Shrine, Bill's Place, Mushtari, Silvana, CUP @ Africa Center, El Kallejon, The Chipped Cup, LAAMS, The Ten Bells, Saraghina, LunÀtico, Forró New York, Silent Book Club et Reading Rhythms (adresse à vérifier à chaque séance), plus 5 conseils courts (The Edge, Book Club Bar, Cafe Erzulie, Hibiscus Brew, Ginjan). Ancien conseil de Bill's Place (par Lenox Ave) supprimé : ce chemin frôle une zone.
- Limite : trajets approchés (pas d'itinéraire réel) ; un itinéraire Google Maps peut passer ailleurs.

## 19 décembre 2026 (v2.40.0 : 2e lot de perles cachées)
- Demande de Julie : d'autres perles, avec une attention particulière à la sécurité. Règle : « tout ce qui passe le test » des zones à éviter le soir.
- Test : chaque adresse passée dans zoneAt (js/zones.js). Aucune à moins de 50 m d'une zone ; Bill's Place à environ 180 m (conseil d'accès le soir ajouté), CUP @ Africa Center à 100 m et Mushtari à 150 m (cafés de jour).
- 14 fiches existantes taguées « Perle cachée » : Marjorie Eliot, Bill's Place, Barbès, LunÀtico, Terraza 7, Arthur's Tavern, Cha-An, CUP @ Africa Center, Mushtari, Greenacre Park, Roxy Cinema, Silent Book Club, vernissages de Chelsea, Russian & Turkish Baths.
- r968-r977 : Lexington Candy Shop, The Chipped Cup, Housing Works Bookstore Café, Cafe con Libros, Hibiscus Brew, Milk & Roses, Palenque (arepas sans gluten), Pete's Candy Store, Cellar Dog, Bohemian Hall & Beer Garden. Drapeau Tchéquie ajouté. Coordonnées approchées à un pâté de maisons près.
- Écartés : The Owl Music Parlor (fermé fin 2025), Sunny's Bar (Red Hook, isolé le soir), Rue B (fermé), Jalopy (statut non confirmé).
- Script : tools/perles_2026_12_19b.py (relançable, après perles_2026_12_19.py, avant build.py).

## 19 décembre 2026 (v2.39.0 : 14 perles cozy, bohèmes et cafés pour télétravailler)
- Demande de Julie : des « perles » pas chères, originales, cozy, pour un café ou télétravailler, sans gluten si possible ; pas de lieux chics ni de spots à influenceurs. Toutes choisies par Julie.
- r954-r967 : Ginjan Cafe (East Harlem), Postcrypt Coffeehouse (folk gratuit, Columbia), Hungarian Pastry Shop, église des marins norvégiens, église de Suède, Book Club Bar, The Uncommons, Caffe Reggio, Crossroads Cafe, Cafe Erzulie (sur événements seulement), Ngatso Cafe, Mya Coffee (sans gluten), Reforesters Laboratory (sans gluten), Root Hill Cafe (carte sans gluten). Silvana (r210) déjà présente : marquée « Perle cachée ».
- Toutes vérifiées sur Google Maps le 19 déc. (ouvertes, note, horaires, coordonnées exactes) et sur les sites officiels. Nouveau tag « Perle cachée » ; drapeaux Hongrie, Norvège, Suède ajoutés.
- Écartés : Ground Central et Alice's Tea Cup Chapter II (fermés), Alice's Tea Cup et Devoción (trop « Instagram »), Little Choc Apothecary (statut incertain), Black Cat LES (4,1/5).
- Script : tools/perles_2026_12_19.py (relançable, avant build.py).

## 19 décembre 2026 (v2.38.0 : vérification des fiches récentes, infos complétées et belles plages)
- Passe Google Maps (navigateur de Claude) sur 87 fiches récentes ou complétées le 13 déc. : toutes ouvertes. Horaires corrigés : Café d'Anvers, Sylla (1664 Park Ave), Cocotazo, Cuchifritos, Lechonera La Isla (devenue « La Pequeña Lechonera » sur Maps), Quesadillas Doña Maty, Zabb PuTawn, Bánh, Saigon Social, Tanoshi, Bungalow, Marjorie Eliot (interphone 107).
- Liens corrigés : Hamilton (la page anglaise menait à Londres), MJ, Harry Potter, & Juliet (Broadway Direct renvoyait vers Chicago), Abracadabra, Southampton, Watch Hill (domaine à vendre, remplacé par RI Parks), Reading Rhythms.
- Prix confirmés sur les sites officiels : Russian & Turkish Baths 60 $ (créneaux réservés aux hommes signalés), Seastreak Sandy Hook 60 $, Long Beach 16 $, NYTW CheapTix 25 $, LincTix 32-35,50 $.
- Champ interne aVerifier levé partout. Script : tools/verifier_2026_12_19.py (à lancer après completer_2026_12_13.py, avant build.py).

## 13 décembre 2026 (infos manquantes complétées et belles plages, sans Chrome ; publié en v2.38.0)
- 9 escapades plage ajoutées (r813-r821) : Jones Beach, Long Beach, Sandy Hook, Asbury Park et Ocean Grove, Cape May, Southampton (Coopers Beach), Block Island, Watch Hill et Misquamicut, Robert Moses et le phare de Fire Island. Trajet sans voiture depuis 103 St, budget, saison, foule, plages naturistes signalées.
- 165 fiches complétées : prix, lien officiel, « Éviter la foule », réservation ; drapeau « Infos à reconfirmer » levé sur les fiches déjà vérifiées (Google Maps ou site officiel, 10-13 déc.).
- Fait sans Google Maps : chaque complément est noté dans « Vérification » ; les champs à repasser dans Chrome sont listés dans le champ interne aVerifier. Script : tools/completer_2026_12_13.py (relançable).

## 15 décembre 2026 (v2.36.1 : mise à jour bimensuelle, publiée le 18 déc.)
- Événements : NYC Broadway Week d'hiver ajoutée (19 janv. – 11 févr. 2027, site NYC Tourism) ; sapin du Rockefeller Center affiché en cours jusqu'à mi-janvier (date exacte à vérifier) ; Winter Jazzfest 2027 (12-19 janv.) reconfirmé ; Off-Broadway Week annoncée pour l'hiver 2027 sans dates. Restaurant Week (19 janv. – 11 févr.) reconfirmée sur le site officiel.
- Pas encore de dates 2027 publiées : Phagwah Parade, Hanami Nights, Macy's Flower Show, Japan Fes, Smorgasburg, Queens Night Market, Off-Broadway Week.
- Lieux : toutes les fiches ont été vérifiées sur Google Maps le 10 déc. ; ce passage croise les listes de fermetures d'octobre et novembre 2026 (WhatNow, presse NYC) avec le guide : aucune fiche concernée. Friedman's prépare une adresse au 541-555 Amsterdam Ave (pas encore ouverte, à surveiller).
- Nouvelles adresses : aucune (piste écartée : Vinny's Gluten-Free Kitchen, cuisine partagée et informations contradictoires).
- Reprise de la vérification des lieux au prochain passage : fiches non vérifiées sur Maps le 10 déc. (r023, r033, r034, r042, r052, r054…) puis restaurants r001 et suivants.

## 10 décembre 2026, soir (v2.19.2 : audit Google Maps de toutes les fiches)
- 359 lieux qui ont une fiche Google Maps vérifiés un par un dans le Chrome de Julie (ouvert ou fermé, note et nombre d'avis, horaires de la semaine, adresse). Relevés bruts : notes de l'audit hors dépôt.
- 332 notes Google mises à jour (date du relevé : 10 déc. 2026) ; 173 fiches reçoivent les horaires exacts de Google Maps (tools/maps_hours.json, clé « override »), ce qui alimente « Ouvert maintenant » (247 fiches sur 513 au lieu de 221).
- Gardé tel quel : horaires des théâtres, cinémas, cours, églises, musées aux soirées gratuites, monuments et lieux à plusieurs adresses (le texte de la fiche est plus précis que la fiche Maps).
- Retiré : r884 T-Time Boba (fermé définitivement sur Google Maps). Signalé : r689 Kimberly Spa « fermé temporairement ».
- Adresse corrigée : r347 Shu Jiao Fu Zhou au 295 Grand St.
- Broadway : SIX (r749) et & Juliet (r753) s'arrêtent le 3 janvier 2027.
- Non vérifiés sur Maps (pas de fiche unique ou résultat ambigu) : r023, r033, r034, r042, r052, r054, r056, r058, r066, r083, r085, r095, r099, r103, r207, r513, r578, r582, r583, r716, r731, balades, Greenmarkets, bons plans sans adresse.

## 10 décembre 2026 (v2.16.2 : épilation au fil, jambes et aisselles, massages des pieds)
- Demande de Julie : des salons d'épilation des sourcils au fil (indiens éventuellement), des esthéticiennes pour les jambes et les aisselles, et de bons masseurs de pieds, à Chinatown et ailleurs.
- Rubrique Beauté : r681 Waxing & Threading Spa (Lexington, 108th St), r682 Shobha Midtown East (fil, cire et sucre ; tarifs du site), r683 Gulzar Beauty Salon (Jackson Heights, fil à 5 $), r684 European Wax Center First Avenue (jambes 91 $, aisselles 30 $), r685 Uni K Wax (84th St, -50 % la première fois).
- Rubrique Bien-être, nouveau type « Massage des pieds » : r686 Green Forest Foot & Body Work (93rd St), r687 Relax Health Spa 999 (62nd St), r688 Renew Day Spa (10 Bowery, 4,9/5 sur 6 443 avis Google), r689 Kimberly Spa (Elizabeth St, ouvert jusqu'à 1h), r690 Zhizu Reflexology (Bayard St).
- Vérification sans Google Maps (navigateur non connecté) : sites officiels, Fresha, Atly, MapQuest, Groupon, Birdeye, NYC Tourism, Time Out. Écartés : Foot Heaven (fermé définitivement), Sugaring NYC UES (3,5/5 sur Yelp), Manat Threading et Nila's (avis anciens ou introuvables).

## 10 décembre 2026 (v2.16.1 : chaque fiche dans la bonne rubrique, plus de doublons)
- Demande de Julie : des restaurants apparaissaient dans Spectacles ; revoir chaque rubrique, supprimer les doublons (pauses café en double dans les balades), retirer des textes toute allusion à la nationalité ou à la personnalité.
- Rubriques (js/rubriques.js) : Spectacles ne prend plus que les spectacles (les restaurants « Avant le théâtre » Don Antonio, Nizza, Guantanamera et un cours de théâtre y entraient par leurs mots-clés) ; Sortir le soir sans les cultes gospel du dimanche ni les cours de danse ; Courses & marchés sans les grands magasins, la déco et les ustensiles (restés dans Shopping) ; Monuments & visites sans restaurants, stade, billetterie, marché aux puces ni épicerie (toujours dans le programme et les quartiers) ; Manger & boire reprend tous les cafés et boulangeries.
- Fiches : Baked Cravings (r005) et By the Way Bakery (r024) passent de Shopping à Manger & boire ; Cumbe (r090) et Ailey Extension (r092) passent en Cours & ateliers (type « Cours de danse »). Doublons retirés : r477 (TDF, déjà r520) et r478 (LincTix, compris dans r521).
- Balades : quand le café en route, la pause sans gluten ou une étape sont le même lieu (The Townhouse Cafe, Bub's Bakery, Sixteen Mill, Mushtari, TAP, Cha-An, Senza Gluten by Jemiko, Russ & Daughters…), il n'apparaît qu'une fois (js/walks.js, règle valable pour toutes les balades à venir).
- Textes : retrait de « idéal pour une Française », « pas pour une Française sans gluten », « dans sa langue », « troupe de Français », « club des introvertis », « retrouver de vraies pâtisseries françaises » ; cartes d'anglais sans Paris.

## 10 décembre 2026 (v2.12.0 : rubrique Anglais et « Word on the Street »)
- Demande de Julie : des flashcards d'anglais B2 à C2 (phrasal verbs, idioms, proverbes, collocations à compléter, pas de prepositional verbs). Recto : l'expression et deux phrases en contexte ; verso : l'explication en anglais.
- 254 cartes dans tools/english.txt (79 phrasal verbs, 103 idioms, 34 proverbes, 38 collocations à trou ; B2 83, C1 131, C2 40), converties en data/english.json par tools/english.py (contrôle du format, des trous et des doublons).
- Rubrique « Anglais » (famille Vivre ici) : révision par boîtes de Leitner (1, 3, 7, 16, 35 jours) sans score ni série, sens inverse facultatif à partir de la boîte 3, filtres niveau/type/thème, liste avec recherche, audio par la synthèse vocale du navigateur. Progression dans le carnet (incluse dans la sauvegarde).
- Accueil : carte du jour « Word on the Street » (titre choisi par Julie). Chercher trouve aussi les cartes.
- Exemples et explications rédigés pour l'appli, rien de recopié des ouvrages de référence (servis seulement à calibrer les niveaux). Vérification : fréquence de chaque expression, sous la forme employée dans la phrase, dans Google Books Ngram (corpus anglais américain, 2010-2019) ; YouGlish (vidéos en anglais américain) pour les tournures surtout orales. Remplacés après vérification : « a grueling commute » (rare) par « a grueling schedule », « wear out your welcome » par « overstay your welcome » (forme la plus courante aux États-Unis). Retirés car trop faciles (B1) : move out, tidy up, show up, figure out, pay attention, keep in touch, etc.

## 10 décembre 2026 (v2.11.2)
- Horaires relevés sur Google Maps le 10 déc. pour 86 adresses dont le texte était imprécis (« à confirmer », « horaires sur Google »…) : tools/maps_hours.json, appliqué par tools/practical.py (texte lisible + filtre « Ouvert maintenant », 143 fiches au lieu de 56). Corrections : Gray's Papaya n'est plus ouvert 24 h/24 (8h-23h) ; Polanco Social fermé le vendredi (casher). Odo East Village : horaires Time Out.

## 10 décembre 2026 (v2.11.0 : féminisme, bricolage, prise de parole, corps)
- Demande de Julie : des expériences insolites, féministes et stimulantes intellectuellement, pas forcément liées au corps ; priorité au bricolage entre femmes et à la prise de parole, la négociation et l'affirmation de soi. Pas de moto.
- Fiches visibles dans la rubrique Cours & ateliers : r580 Museum of Sex, r581 « The Dinner Party » au Brooklyn Museum, r582 ateliers gratuits de The Pleasure Chest, r583 photo boudoir chez Le Studio NYC, r584 Dykes With Drills (bricolage, Brooklyn Army Terminal), r585 Makeville (menuiserie pour femmes), r586 East Side Toastmasters au 92NY, r587 visite She Was Here.
- Nouveaux types : Corps & féminisme, Histoire des femmes, Bricolage & menuiserie, Prise de parole & affirmation. r577 Compleat Sculptor : ajout de l'atelier de moulage sur le vif (295 $).
- Écartés : Lesbian Herstory Archives (retiré à la demande de Julie), ateliers de moulage intime (aucun à New York), Vulva Gala (Californie), Boudoir Studios New York (près de Rochester), Bluestockings (fermée fin 2025), conférences du Barnard Center for Research on Women (souvent réservées aux étudiantes), Morbid Anatomy (cours en ligne), NYAM (atelier d'anatomie arrêté en 2017), Ms. Fix It et Miss Fix It NYC (inactifs depuis 2019), Work Smart de l'AAUW (ateliers en personne suspendus), ateliers « assertive communication » du groupe Meetup A Vibrant Social Life (organisé par un centre de Scientologie), Women's Moto Project (Californie), cours de l'American Management Association (2 695 $).

## 10 décembre 2026 (v2.10.0 : cours d'art, boxe, self-défense, ateliers femmes)
- Demande de Julie : tous les cours de peinture, sculpture, dessin, poterie et céramique, boxe et self-défense pour femmes, et ateliers pour femmes qui s'assument, avec prix, format, niveau débutant et distance depuis 103 St.
- 19 fiches r561-r579 dans « Cours & ateliers » : self-défense r561-r566 (FIT HIT, SMASH gratuit, Active Studios, Prepare/IMPACT, CAE gratuit, FEAR LESS GRRL) ; boxe r567-r570 (G.A.N.G. UP cours femmes, Mendez Harlem, Church Street, Gleason's) ; poterie r571-r573 (Mila's à 5 min, Earthworks, Pottery Studio 1 UWS) ; dessin r574-r575 (Sketch Night Society of Illustrators, Drop-in Drawing du Met Cloisters) ; sculpture r576-r577 (NY School of the Arts, Compleat Sculptor) ; ateliers femmes r578-r579 (NY School of Burlesque, Body & Pole).
- Mises à jour : r086 92NY (céramique et acrylique débutantes, prix), r088 Art Students League (séances libres à 15 $), r087 et r089 en « Poterie & céramique ».
- Nouveaux champs format (format et niveau) et trip (trajet depuis 103 St), affichés dans la fiche et corrigeables. Nouveaux types : Poterie & céramique, Dessin & peinture, Sculpture, Boxe, Self-défense, Burlesque & pole dance.
- Vérifié le 10 déc. sur les sites officiels (prix, dates) et notes Google/Bing/Yelp. Coordonnées : Nominatim.
- Écartés : WWBOX (salle fermée en 2024), HAVEN Boxing (fermeture), HEX Boxing (Massachusetts), Female Fight Club (Riverdale, surtout fitness), Self Offense (aucun prix publié).

## 10 décembre 2026 (v2.9.1 : friperies et seconde main)
- Demande de Julie : toutes les friperies adaptées à un style moderne et bohème, seconde main pas chère mais de qualité, portable au quotidien.
- 19 fiches r621-r639 dans la rubrique Shopping : Goodwill, Vintage Thrift Shop, City Opera Thrift, Buffalo Exchange, Crossroads, Beacon's Closet, Flamingos (au poids), AuH2O, Screaming Mimis, Monk, Awoke, 10 Ft Single, Antoinette, Mirth, Urban Jungle ; marchés Artists & Fleas, Chelsea Flea, Brooklyn Flea ; calendrier des bonnes affaires (r639).
- Chaque fiche : style, gamme de prix, astuces (remises, jours calmes) et trajet depuis 103 St (ligne 6). Vérifié le 10 déc. via Bing/Yelp dans Chrome (Google en CAPTCHA) et sites officiels.
- Écartés car fermés : Miss Master's Closet, Fox & Fawn, Angel Street Thrift. Dobbin St Co-op (devenu surtout meubles) non retenu.

## 10 décembre 2026 (v2.9.0 : navigation par rubriques)
- Demandes de Julie : voir toutes les rubriques sans passer par Explorer (disposition A+B validée), contenu pour « vivre comme une Américaine » : match (surtout basket), beauté, fêtes et rituels américains ; cinémas grand public avec bons plans ; type de chaque cinéma.
- Nouvelle barre : Accueil · Chercher · Agenda · Yoga · Carnet. Accueil = grille de 19 rubriques en 4 familles ; rangée de rubriques collée en haut de chaque rubrique. Anciens liens (#explorer, #theatre, #balades, #local) redirigés. Rubriques configurées dans js/rubriques.js.
- Fêtes & rituels : tools/rituals.json (f01-f12), reliés aux événements et adresses existants, dans la recherche.
- 21 fiches r420-r440 : sport r420-r428 (Liberty, Nets, Knicks/St. John's au Garden, Rucker Park, The Cage, Dyckman, Yankees, Mets, Cyclones) ; cinémas grand public r429-r434 (AMC Lincoln Square, AMC Harlem, Regal Union Square, Regal Essex, Alamo Drafthouse, NYC Cinema Week) ; beauté r435-r437 et r439. Notes vérifiées sur Google Maps le 10 déc.
- Retours de Julie : retrait des tresses africaines (r440) et du bar à brushing r438 (signalé sans licence). Ajouts : coiffeurs sur la ligne 6 r441-r443 (Honeybliss, Mure, Onur) ; massages et spas à petit prix r444-r448 (Season Spa, Fishion, Swedish Institute, Spa 88, World Spa) ; applis Groupon r449 et ClassPass r450.
- Type de chaque cinéma (art et essai, répertoire, grand public, ciné-dîner…) dans placeType.

## 10 décembre 2026 (v2.8.2)
- Demande de Julie : un 2e YMCA direct en métro, et le 92NY avec piscine, salle et prix.
- r530 Vanderbilt YMCA (224 E 47th St) : ligne 6 sans changement jusqu'à 51 St, environ 12 min de métro et une vingtaine de minutes de porte à porte (Google Maps, 10 déc.) ; 129 $ par mois. Aucun YMCA n'est à 10 minutes de porte à porte.
- r531 92NY May Center : piscine, salle, cours collectifs ; pass journée 35 $, abonnement sur rendez-vous (tarifs non publiés).

## 10 décembre 2026 (v2.8.0)
- Demandes de Julie : tout le théâtre, en anglais comme en français (classiques, immersif, exigeant), tous les cours de théâtre en anglais, et le YMCA le plus proche.
- 29 fiches r501-r529. Salles : TFANA, Classic Stage Company, BAM, St. Ann's Warehouse, Park Avenue Armory, The Public, NYTW, La MaMa, Signature, Lincoln Center Theater, Irish Rep, Classical Theatre of Harlem (gratuit en juillet), Shakespeare Society. Immersif : Masquerade, Drunk Shakespeare (Sleep No More et Life and Trust sont fermés). En français : Florence Gould Theater (L'Alliance, Crossing the Line), Cultural Center du Lycée Français, L'Atelier Théâtre NY, festival Seuls en Scène (Princeton). Billets : TDF (42 $ par an), cartes jeunes (Hiptix, LincTix, MTC35, New Deal).
- Cours : UCB Improv 101, The PIT (à la séance), Shakespeare Forum (atelier ouvert du mardi, 99e rue), Stella Adler, Atlantic, T. Schreiber, Lee Strasberg ; prix ajoutés à Barrow Group et HB Studio (r067), Magnet (r414) et Brooklyn Comedy Collective (r323).
- r529 Harlem YMCA (le plus proche de la station 103 St) ; le 92NY (r086, pas un YMCA) signale son centre sportif.
- Nouveaux types de lieu : « Théâtre immersif », « Cours de théâtre & impro » (r067 y passe), « Salle de sport & piscine ». Lieux vérifiés sur Google Maps le 10 déc. (ouverts, 3,8 à 4,8/5).
- Non ajoutés : le Théâtre du Rond-Point n'a pas d'antenne à New York ; le nouveau bâtiment du National Black Theatre (Fifth Ave) n'apparaît pas encore comme ouvert.

## 10 décembre 2026 (v2.7.0)
- Demandes de Julie : cinémas de quartier, rencontres, escapades d'un jour, carte IDNYC, filtres « pluie », « ouvert maintenant », « gratuit », et une façon de noter « j'y suis allée ».
- 19 fiches : cinémas r401-r409 (Film Forum, Metrograph, IFC Center, Paris Theater, Film at Lincoln Center, Nitehawk Williamsburg, Maysles, Museum of the Moving Image, Roxy Cinema) ; rencontres r410-r415 (Langroops, Silent Book Club NYC, New York Cares, L'Alliance New York, Magnet Theater, Timeleft) ; escapades r416-r418 (Dia Beacon, Storm King, Sleepy Hollow) ; r419 carte IDNYC. Cold Spring (r080) passe dans « Escapades d'un jour ». Lieux vérifiés ouverts et notés 4,2 à 4,7/5 sur Google Maps le 10 déc.
- Nouvelles catégories « Cinéma », « Rencontres », « Escapades d'un jour » ; nouveau quartier « Hors de New York ».
- tools/practical.py : champ shelter (à l'abri / plein air / mixte, d'après le type de lieu) et openHours (horaires lus seulement quand le texte est sans ambiguïté : 42 fiches sur 234).
- Filtres rapides Plan pluie, Ouvert maintenant, Gratuit ; bouton « J'y suis allée » (date + mot) et section « Mes souvenirs » dans le carnet (inclus dans la sauvegarde).

## 9 décembre 2026 (v2.6.1)
- Playlist : ajout de Wham! « Wake Me Up Before You Go-Go » (WhamVEVO, paroles Genius 118907), demande de Julie. Ajout de « You're the One That I Want » (Grease, extrait du film choisi par Julie, paroles Genius 710426) et de Bruce Channel « Hey! Baby » (Topic, paroles Genius 957781). 89 morceaux.
- Boost (retours de Julie) : liste « La playlist » retirée, encadré compact avant le 1er tirage, bouton « Écouter sur YouTube » blanc (distinct de « Tirer au sort »), bouton « Voir les paroles » (paroles fermées par défaut, même style que « Écouter sur YouTube »), lien « Retirer du tirage » de nouveau lisible.

## 9 décembre 2026 (v2.3.0)
- Playlist (demande de Julie) : 86 morceaux. Retiré Be My Baby ; Empire State of Mind remplacé par la version JAY-Z ft. Alicia Keys ; 40 titres ajoutés (déjà présents : Take the "A" Train, Family Affair, Crazy in Love, The Boy Is Mine, At Last, Like a Prayer, Faith). Vidéos vérifiées par oEmbed (VEVO, chaîne de l'artiste ou « Topic »).
- Chaque morceau a un lien « Voir les paroles » vers Genius (pages vérifiées le 9 déc.) ; les paroles ne sont jamais recopiées dans le dépôt. Playlist complète repliée sous le Boost.
- A-Tisket, A-Tasket = version Ella Fitzgerald (aucun enregistrement d'Etta James trouvé) ; « Revolution » = Talkin' 'Bout a Revolution ; Laissez-moi danser = Waxx & Pomme (lien donné par Julie).

## 9 décembre 2026 (v2.2.2)
- Brunchs et déjeuners avec patio, jardin ou terrasse (demande de Julie) : r142 Uva (UES), r143 Lindens (Hudson Square), r144 Rosemary's (West Village), r145 Chama Mama (Chelsea), r146 Cafe Spaghetti et r147 Frankies 457 (Carroll Gardens), r148 Cafe Mogador, r149 Sunday in Brooklyn et r150 Maison Premiere (Williamsburg), r151 Fornino (Greenpoint). Toutes ouvertes et notées 4,3 à 4,8/5 sur Google le 9 déc.
- Tags « Patio » ajouté à r008, « Brunch » et « Jardin » à r013. Drapeaux Géorgie et Maroc ajoutés.
- Écartés car fermés définitivement : Thyme & Tonic (UWS), Gran Eléctrica (DUMBO), Yefsi Estiatorio (UES), Rabbithole (Williamsburg) ; Gaudir (East Harlem) introuvable sur Google Maps.

## 8 décembre 2026 (v2.2.1)
- r137 Sans Bakery : note Google 4,2/5 (25 avis), adresse précisée, pas d'horaires fixes affichés.
- Reprise de la vérification des lieux : r043.

## 8 décembre 2026 (v2.2.0)
- Nouvel encart « Quoi de neuf » en haut d'Explorer (js/news.js) : nouvelles adresses, nouveaux événements et dates à venir depuis la dernière visite, calculés à partir des données ; fermé d'un geste (« Vu »). Mode d'emploi mis à jour.
- Reprise de la vérification des lieux : r043.

## 8 décembre 2026 (v2.1.3)
- Noglu : adresse confirmée au 1260 Madison Ave (site officiel). Ciccio Cincin : note The Infatuation 7,5/10 et plats conseillés.
- Lieux vérifiés, aucune fermeture prouvée : r035-r042, r049, r054-r061, r104-r106, r108-r113, r115-r117 (29 lieux).
- Reprise de la vérification des lieux : r043-r048, r050-r053, r107, r114, puis r062 et suivants (r118-r136 contrôlés sur Google Maps le 7 déc.).

## 8 décembre 2026 (v2.1.2)
- Liste Modern Luxury des boulangeries sans gluten : 7 sur 9 déjà présentes ; ajout de r140 Postcard (West Village) et r141 Noglu (UES).
- r139 Ciccio Cincin : aubergine cuite ajoutée aux plats sans gluten.
- Reprise de la vérification des lieux : r035.

## 8 décembre 2026 (v2.1.1)
- Adresses ajoutées : r137 Sans Bakery (Long Island City, 100 % GF certifiée), r138 Kati Shop (thaï 100 % GF, 3 adresses à Midtown), r139 Ciccio Cincin (italien, West Village).
- À faire : compléter avec les boulangeries de la liste Modern Luxury.
- Reprise de la vérification des lieux : r035.

## 8 décembre 2026 (v2.0.13)
- Événements : dates 2027 ajoutées pour Winter Jazzfest (12-19 janv.), parade du Nouvel An lunaire (21 févr.) et Orchid Show (6 févr.-25 avr.) ; Holiday Train Show corrigé (fin le 10 janv. 2027, source NYBG).
- Adresses : aucune ajoutée (critères non réunis : voir « À valider » du passage).
- Lieux : r001 à r034 vérifiés (restaurants, cafés, boulangeries), aucune fermeture prouvée.
- Reprise de la vérification des lieux : r035.

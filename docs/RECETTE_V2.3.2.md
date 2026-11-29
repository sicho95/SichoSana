# v2.3.2 — expérience
Base r9 validée. Douze méditations, cadences maximales de 50/30/20 secondes, même identité et débit Vivienne que yoga, neuf jeux illustrés et deux séances enfants de 3 min. Couvertures spécifiques, sans diamant. Les nouvelles images doivent être transférées et contrôlées avant recette. Notifications Web Push distinctes, non réalisées dans ce lot. Tests sur appareils réels et écoute manuelle requis.

## Assets, collections et validation
Neuf illustrations enfants originales, planche aquarelle découpée en neuf WebP 418x418. Archive exacte SichoSana_enfants_v232.zip à déposer dans la branche feature/v2.3.2-experience. Les 20 couvertures adultes sont des photos gratuites Unsplash choisies une à une, sources dans static/data/experience-sources.json, licence https://unsplash.com/license. Elles seront importées localement par CI et figées par SHA-256 (aucune dépendance réseau pendant la pratique). Les maquettes produites par génération d'image ne sont pas utilisées. Les photos doivent encore être téléchargées et revues visuellement. Quatre parcours de trois méditations, 12 thèmes et onglet Enfants. Le moteur utilise des secondes exactes et un seul débit (-22 %), sans ponctuation artificielle. Le test du pack impose la durée réelle de chaque intervention inférieure à son créneau. Recette automatisée non encore passée, audition et vérification sur iPhone requises. Notifications toujours à implémenter.

## Rythme des enfants
Durée indicative : explorateur 6 minutes, animaux 8 minutes. La progression se fait exclusivement au bouton, sans compte à rebours contraignant, même après la durée indicative. Le chronomètre mesure le temps réel du jeu et de la séance. Aucun maintien prolongé demandé : les enfants peuvent alterner les gestes et se reposer. La dernière étape permet de terminer explicitement.

## Transitions enfants
Neuf transitions contextuelles pour les dix passages des deux séries (chat vers papillon partagé). Un clip de préparation par posture et un encouragement distinct après installation. Transition en appuyant sur Suivante, puis encouragement vers 20 secondes ; aucune progression de posture automatique. En revenant en arrière, consigne d'installation de la posture cible. Vérification des durées audio et test navigateur dédiés.

## Ajustement du rythme enfants
Progression manuelle OU automatique après 120 secondes actives par jeu (consigne, mouvement, repos compris). Le bouton Pause suspend le délai. Même transition contextuelle dans les deux cas, nouveau délai à chaque étape. Les durées de 6 et 8 minutes restent indicatives ; plafond de 12 minutes actives pour six jeux en laissant l'automatisme avancer, hors pause et retours en arrière. Aucun maintien immobile imposé. Ce réglage remplace le fonctionnement exclusivement manuel décrit précédemment.

## Recette du 29 novembre
Archive enfants reçue, neuf empreintes validées. Le téléchargement par les pages Unsplash a échoué HTTP 401. Le manifeste référence désormais les URL publiques des images relevées sur les pages des auteurs, et leurs noms. La récupération de ces fichiers depuis le runner doit encore être confirmée ; les visuels sont ensuite stockés localement. Après recette et validation sur Nestor, inventorier les commits non intégrés, fusionner la version validée vers main, conserver les versions de secours avec tags et retirer uniquement les branches et archives redondantes. Aucun nettoyage destructif avant validation.

## Correctif installation QNAP
Le commit de livraison contient 160 174 651 octets de fichiers, dont les anciens packs et archives de transfert conservés avant nettoyage. La limite compressée héritée de 150 Mo a bloqué la préparation sur Nestor. Portée à 220 Mo, limite décompressée inchangée à 300 Mo et limite par fichier inchangée à 30 Mo. Contrôles de chemins, doublons, intégrité, tests et retour arrière conservés. Le nettoyage des anciens assets fera l'objet d'une étape après validation réelle.

## r2 — retour terrain
Version installée v2.3.2-r1 confirmée. 101 JPEG RGB standard (58 originaux, 14 variantes, 29 nouveaux visuels) issus des sources validées, sans chargement différé ni traitement spécifique à Alexa, avec repli vers le même original et type MIME explicite. Fond transparent sans cadre gris, masque doux progressif si pris en charge ; texte enfant compact. Nouveau pack V8 : 27 phrases enfants réécrites avec amorce française, vérification des empreintes des 476 fichiers adultes/méditation inchangés. La synthèse multilingue ne permet pas de garantir l'accent par contrôle de hash ; audition réelle obligatoire. Contrôle fonctionnel Echo Show restant. Notifications et nettoyage après recette terrain.

### Priorité qualité originale
Décision utilisateur : conserver systématiquement les PNG adultes et WebP enfants/couvertures d'origine. Le JPEG RGB standard n'est utilisé qu'en cas d'erreur de chargement ou de décodage de l'original, sans discrimination par navigateur. Les deux formats restent disponibles hors ligne. Test navigateur de la priorité et du repli ajouté.

## r3 — recette terrain enfants
30 secondes de jeu par posture, en plus de la préparation de 20 secondes (ou durée de la consigne + 1 s si supérieure). Six jeux = environ 5 minutes, pauses et passages manuels possibles. Compteurs distincts préparation/jeu. Couvertures enfants entièrement contenues, sans recadrage, fondu conservé. Remplacement des interjections ambiguës « Super », « Miaou », « Bravo » par des phrases françaises. Nouveau pack V9 : seules les consignes modifiées sont régénérées ; empreintes des autres fichiers V8 conservées. Prononciation réelle à confirmer par écoute ; même voix Vivienne multilingue et débit. Les tests de durée sont mis à jour.

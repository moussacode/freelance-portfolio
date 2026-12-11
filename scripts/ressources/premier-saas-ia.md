## Avant de commencer {Préparation}

Il te faut trois choses :

- un ordinateur avec Google Chrome ;
- ton compte Gmail personnel, pas un compte d’école ou d’entreprise (ceux-là peuvent bloquer la publication) ;
- une idée, même petite.

Tout est gratuit. Personne ne te demandera de carte bancaire.

| Outil | Lien | À quoi il sert |
|---|---|---|
| Google AI Studio | [aistudio.google.com](https://aistudio.google.com) | Construire ton app et la mettre en ligne |
| Claude | [claude.ai](https://claude.ai) | T’aider à écrire ton texte pour l’IA |
| ChatGPT | [chatgpt.com](https://chatgpt.com) | Le même rôle que Claude, au choix |

## Étape 1 · Trouve un vrai problème (5 min)

Une bonne app aide une vraie personne à gagner du temps, de l’argent ou de l’énergie. Regarde autour de toi : ta famille, tes amis, ton quartier, ton travail.

Pour savoir si ton problème est réel, pose-toi trois questions :

1. Qui a ce problème ? Tu peux donner le nom d’une vraie personne.
2. Comment fait-elle aujourd’hui ? Un cahier, Excel, WhatsApp… Si elle bricole, le problème est réel.
3. Est-ce que ça lui coûte assez pour changer d’outil ?

Puis complète cette phrase :

> Pour **\[qui\]**, qui **\[a ce problème\]**, mon app **\[fait ceci\]**.

**Exemple :** pour les membres d’une tontine, qui perdent le fil des versements, mon app note chaque versement et montre qui a payé.

**Pas d’idée ?** Choisis-en une : suivre les commandes d’une boutique WhatsApp, gérer les cotisations d’une association, réserver un créneau chez un coiffeur, suivre ses dépenses du mois.

## Étape 2 · Écris ton texte pour l’IA (15 min)

L’IA ne devine pas. Plus ton texte est clair, plus ton app sera proche de ce que tu veux. Ce texte s’appelle un « prompt » : c’est simplement le message que tu envoies à l’IA.

1. Ouvre [Claude](https://claude.ai) ou [ChatGPT](https://chatgpt.com).
2. Copie ce message, en remplaçant la partie entre crochets par ta phrase de l’étape 1 :

```
Je veux créer une application web simple : [ta phrase de l’étape 1].
Pose-moi 5 questions maximum pour bien comprendre mon besoin.
Ensuite, écris un seul texte complet pour Google AI Studio, en français, organisé en 6 parties :
BUT, UTILISATEURS, DONNÉES, FONCTIONNALITÉS (3 maximum), DESIGN, HORS PÉRIMÈTRE.
Demande une inscription par email ou Google, et que chaque utilisateur ne voie que ses propres données.
```

3. Réponds à ses questions.
4. Copie le texte final qu’il te donne. Tu le colleras à l’étape 3.

Les 6 parties de ton texte, en clair :

| Partie | Ce que tu écris | Exemple (tontine) |
|---|---|---|
| But | Ce que fait l’app, en une phrase | Suivre les cotisations d’une tontine entre amis |
| Utilisateurs | Qui se connecte, qui voit quoi | Le responsable s’inscrit par email |
| Données | Ce que l’app garde en mémoire | Membres, cotisations de 10 000 FCFA par semaine |
| Fonctionnalités | 3 actions maximum | Créer la tontine, noter qui a payé, voir le total |
| Design | Couleurs, style | Vert foncé, sobre, facile sur téléphone |
| Hors périmètre | Ce que l’app ne fait pas | Pas de paiement en ligne |

**Le piège :** demander 15 fonctionnalités d’un coup. Commence petit, tu pourras ajouter le reste après.

## Étape 3 · Construis ton app dans Google AI Studio (20 min)

1. Va sur [aistudio.google.com](https://aistudio.google.com) et connecte-toi avec ton Gmail personnel.
2. Dans le menu à gauche, clique sur **Build**.
3. Colle ton texte de l’étape 2 dans la grande zone de texte, puis envoie.
4. Attends. L’IA écrit le code et ton app apparaît à droite. Ça prend quelques minutes.
5. Si un bouton **Enable Firebase Firestore** apparaît, clique dessus. C’est ce qui permet à ton app de garder les données en mémoire.
6. Si on te demande d’activer la connexion des utilisateurs (authentification), accepte.

Pendant que ça charge, ne ferme pas l’onglet et ne renvoie pas le texte une deuxième fois.

**À savoir :** le nom du modèle d’IA utilisé s’affiche en haut. Chaque modèle a une limite par jour. Si tu la dépasses, regarde la partie « Si tu bloques ».

## Étape 4 · Teste ton app comme un vrai utilisateur (10 min)

Ton app marche quand quelqu’un d’autre peut l’utiliser sans toi. Fais ces 3 tests :

1. **Utilise-la.** Inscris-toi, ajoute des données, clique sur chaque bouton.
2. **Recharge la page.** Tes données sont toujours là ? Alors elles sont bien enregistrées.
3. **Change de compte.** Ouvre une fenêtre privée, connecte-toi avec un autre compte. Tu ne dois pas voir les données du premier compte.

Note sur une feuille tout ce qui ne marche pas ou qui te gêne. Tu t’en serviras à l’étape 5.

## Étape 5 · Améliore ton app (15 min)

Pour changer quelque chose, écris à l’IA dans la zone de discussion d’AI Studio. La règle : **un message = un changement**. Sois précis.

- « Ajoute un bouton Partager sur WhatsApp qui envoie le résumé de la tontine. »
- « Mets les boutons en vert foncé et agrandis le texte sur téléphone. »
- « Quand je clique sur Enregistrer, rien ne se passe. Corrige ce problème. »

Après chaque changement, refais rapidement les tests de l’étape 4. Si l’IA casse quelque chose, dis-le-lui simplement : « Ce qui marchait avant ne marche plus : [explique]. Remets-le comme avant. »

## Étape 6 · Publie et partage ton lien (5 min)

1. Clique sur le bouton **Publish** en haut à droite.
2. Suis les étapes. À la fin, tu obtiens un lien public qui se termine par .ai.studio (ou .run.app).
3. Ouvre ce lien sur ton téléphone pour vérifier qu’il marche.
4. Envoie-le à 5 personnes de ton entourage et demande-leur ce qu’elles en pensent.

Tu peux avoir jusqu’à 2 apps publiées en même temps par compte Google. Pour en publier une troisième, il faudra en retirer une.

## Si tu bloques {Aide}

| Ce qui se passe | Ce que tu fais |
|---|---|
| Message de limite atteinte (quota) | Change de modèle en haut de l’écran, ou continue avec un autre compte Gmail. |
| Impossible de publier, ou accès refusé | Tu utilises sans doute un compte d’école ou d’entreprise. Reconnecte-toi avec un Gmail personnel. |
| Erreur « Missing or insufficient permissions » | Clique sur **Fix error** si le bouton apparaît. Sinon, copie l’erreur et envoie-la à l’IA. |
| Page blanche | Recharge la page. Si ça continue, écris à l’IA : « L’app affiche une page blanche. Trouve et corrige le problème. » |
| L’IA a fait autre chose que ce que tu voulais | Dis-lui précisément ce qui ne va pas, en une phrase. Ne recommence pas tout. |
| Tu n’as pas d’idée ou tu es perdu | Utilise le [prompt de secours](#prompt-de-secours-l-app-de-tontine), plus bas. |

**Toujours bloqué ?** Lève la main, Moussa ou Abdoulaye viennent t’aider.

## Prompt de secours : l’app de tontine {Plan B}

Si tu n’as pas d’idée ou si ton texte ne donne rien, copie ce texte entier et colle-le dans Google AI Studio (étape 3).

```
Crée une application web simple en français pour gérer une tontine entre amis.
BUT
Aider le responsable d’une tontine à suivre qui a payé et combien a été collecté.
UTILISATEURS
Le responsable s’inscrit et se connecte avec son email. Chaque responsable ne voit que ses propres tontines.
DONNÉES
Une tontine (nom, montant par semaine, par défaut 10 000 FCFA).
Des membres (nom, numéro de téléphone).
Des paiements (membre, semaine, payé ou non).
FONCTIONNALITÉS
1. Créer une tontine et y ajouter des membres.
2. Cocher chaque semaine qui a payé.
3. Voir un tableau de bord : total collecté et liste de ceux qui n’ont pas encore payé.
DESIGN
Vert foncé et blanc, simple, facile à utiliser sur téléphone. Montants en FCFA. Pas d’emojis.
HORS PÉRIMÈTRE
Pas de paiement en ligne. Pas de notifications.
```

## Avant de partir, et après l’atelier {Pour finir}

Coche avant de quitter la salle :

- [ ] Mon app est en ligne et j’ai son lien.
- [ ] Mes données restent après avoir rechargé la page.
- [ ] Un autre compte ne voit pas mes données.
- [ ] J’ai relu les textes de l’app (pas de fautes, pas de mots en anglais oubliés).
- [ ] J’ai envoyé le lien à au moins une personne.

Après l’atelier :

- Montre ton app à 5 personnes qui ont le problème et écoute ce qu’elles disent.
- Ajoute une seule amélioration à la fois, avec l’étape 5.
- Ton app est une première version, pas une app finie. Avant d’y mettre de vraies données importantes (argent, informations personnelles), fais-la vérifier par un développeur.
- Garde ce guide : il reste en ligne, tu peux le rouvrir quand tu veux.

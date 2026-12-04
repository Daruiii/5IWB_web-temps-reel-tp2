# TP2 Web temps réel - sondages en direct avec socket.io

Repo git : https://github.com/Daruiii/5IWB_web-temps-reel-tp2

## Lancement

```
docker compose up --build -d
```

Ça lance 2 conteneurs :

- `client` sur http://localhost:3000 : un petit serveur Express qui sert les pages
- `server` sur http://localhost:4000 : Express 5 + TypeScript + socket.io

Les pages :

- http://localhost:3000 : la page participant
- http://localhost:3000/animateur.html : l'espace animateur

Token de test de l'animateur : `animateur-test`

Le token est lu dans la variable `HOST_TOKEN`. Pour en mettre un autre, copier `.env.example` en `.env` et changer la valeur, docker compose la prend tout seul.

Les données sont en mémoire, elles repartent de zéro quand le serveur redémarre.

Il y a 3 salles : Amphi, Salle Lovelace et Salle Turing.

Sans docker : `npm install` puis `npm run dev` dans `server/`, et `npm install` puis `npm start` dans `client/`. Pour le lint, à la racine : `npm install`, `npm run lint` et `npm run format:check`.

## Événements socket.io

Il y a 2 namespaces :

- `/` pour les participants. Il faut envoyer `{ pseudo, sessionId }` dans `auth` à la connexion.
- `/host` pour l'animateur. Il faut envoyer `{ token }` dans `auth`.

Si la connexion est refusée, le client reçoit `connect_error` avec la raison dans `error.message` (pseudo manquant, vide ou déjà pris, token invalide).

Les événements avec une réponse utilisent l'accusé de réception de socket.io. La réponse est toujours `{ ok: true }` ou `{ ok: false, error: "raison" }`.

### Participant vers serveur (`/`)

| Événement    | Données                | Réponse                                                                 |
| ------------ | ---------------------- | ----------------------------------------------------------------------- |
| `room:join`  | `"Amphi"`              | ok, ou salle inconnue / déjà dans la salle. Quitte l'ancienne salle avant |
| `room:leave` | rien                   | ok, ou pas dans une salle                                               |
| `poll:vote`  | `{ pollId, choice }`   | ok, ou sondage clos / choix inconnu / pas dans la salle / déjà voté     |

### Animateur vers serveur (`/host`)

| Événement      | Données                                     | Réponse                                                                 |
| -------------- | ------------------------------------------- | ----------------------------------------------------------------------- |
| `poll:open`    | `{ room, question, choices, duration? }`    | ok, ou salle inconnue / question vide / pas 2 à 4 choix / doublon / durée invalide / déjà un sondage ouvert |
| `poll:close`   | `"Amphi"`                                   | ok, ou aucun sondage ouvert dans la salle                               |
| `host:message` | `{ pseudo, text }`                          | ok, ou message vide / participant dans aucune salle                     |

`duration` est en secondes, entre 5 et 3600. Sans durée le sondage reste ouvert jusqu'à ce que l'animateur le close.

### Serveur vers participant (`/`)

| Événement       | Quand                                              | Données                                         |
| --------------- | -------------------------------------------------- | ----------------------------------------------- |
| `rooms`         | à la connexion                                     | `["Amphi", "Salle Lovelace", "Salle Turing"]`   |
| `room:presence` | à chaque arrivée, départ ou déconnexion dans la salle | `{ room, pseudos }`                          |
| `poll:state`    | en rejoignant une salle, à l'ouverture, à chaque vote, à la clôture | `{ room, poll, results, secondsLeft }` |
| `poll:my-vote`  | en rejoignant une salle où on a déjà voté          | `{ pollId, choice }`                            |
| `host:message`  | quand l'animateur écrit à ce participant           | `{ text }`                                      |

Dans `poll:state`, `poll` est le dernier sondage de la salle (type `Poll`, ou `null` s'il n'y en a pas), `results` donne le nombre de votes par choix, par exemple `{ "Tabs": 2, "Espaces": 1 }`, et `secondsLeft` est le temps restant ou `null`.

### Serveur vers animateur (`/host`)

| Événement    | Quand                                                  | Données                         |
| ------------ | ------------------------------------------------------ | ------------------------------- |
| `rooms`      | à la connexion                                         | la liste des salles             |
| `poll:state` | à la connexion pour chaque salle, puis à chaque changement | `{ room, poll, results, secondsLeft }` |
| `room:stats` | à la connexion, puis à chaque arrivée, départ ou vote  | `{ room, pseudos, voted }`      |

Les résultats partent seulement vers la salle du sondage (`io.to(room)`) et vers `/host`, pas vers les autres salles.

## Comment c'est fait

- Le pseudo est vérifié dans un middleware `io.use` au moment du handshake, comme pour le token animateur sur `/host`.
- Un participant est dans une seule room socket.io à la fois : `room:join` le fait sortir de l'ancienne.
- Les votes sont gardés par pseudo et par sondage, donc se déconnecter et revenir avec le même pseudo ne permet pas de revoter.
- Reconnexion (B1) : la page garde le pseudo, un `sessionId` et la salle dans le `sessionStorage`. Après une coupure, socket.io se reconnecte, la page rejoint la salle toute seule et le serveur renvoie le sondage, les résultats et `poll:my-vote`. Si le serveur croit que l'ancienne connexion est encore ouverte, il la ferme quand le même `sessionId` revient. Un autre onglet avec le même pseudo est toujours refusé.

## Ce qui est fait

F1 à F10 : fait

B1, B2, B3 et B4 : fait

Il ne reste rien de pas fait.

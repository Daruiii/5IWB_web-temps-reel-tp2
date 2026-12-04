const loginForm = document.getElementById("login");
const pseudoInput = document.getElementById("pseudo");
const loginError = document.getElementById("login-error");
const lobby = document.getElementById("lobby");
const me = document.getElementById("me");
const roomsList = document.getElementById("rooms");
const roomInfo = document.getElementById("room-info");
const roomError = document.getElementById("room-error");
const leaveButton = document.getElementById("leave");
const presenceBox = document.getElementById("presence-box");
const presenceCount = document.getElementById("presence-count");
const presenceList = document.getElementById("presence");
const pollBox = document.getElementById("poll-box");
const noPoll = document.getElementById("no-poll");
const pollCard = document.getElementById("poll");
const pollQuestion = document.getElementById("poll-question");
const pollStatus = document.getElementById("poll-status");
const pollChoices = document.getElementById("poll-choices");
const voteMessage = document.getElementById("vote-message");
const connectionText = document.getElementById("connection");
const pollTimer = document.getElementById("poll-timer");
const hostMessage = document.getElementById("host-message");

let socket = null;
let myPseudo = null;
let currentRoom = sessionStorage.getItem("room");
let currentPollId = null;
let myChoice = null;
let lastPollState = null;
let timer = null;

function setRoom(room) {
  currentRoom = room;
  if (room) sessionStorage.setItem("room", room);
  else sessionStorage.removeItem("room");
  roomInfo.textContent = room ? `Tu es dans : ${room}` : "Choisis une salle.";
  leaveButton.hidden = !room;
  presenceBox.hidden = !room;
  pollBox.hidden = !room;
  for (const button of roomsList.children) {
    button.classList.toggle("active", button.dataset.room === room);
  }
}

function renderRooms(rooms) {
  roomsList.replaceChildren();
  for (const room of rooms) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = room;
    button.dataset.room = room;
    button.addEventListener("click", () => joinRoom(room));
    roomsList.append(button);
  }
  setRoom(currentRoom);
}

function renderPresence({ pseudos }) {
  presenceCount.textContent = `(${pseudos.length})`;
  presenceList.replaceChildren();
  for (const pseudo of pseudos) {
    const item = document.createElement("li");
    item.textContent = pseudo === myPseudo ? `${pseudo} (toi)` : pseudo;
    presenceList.append(item);
  }
}

function renderPoll(state) {
  lastPollState = state;
  const { poll, results } = state;
  noPoll.hidden = poll !== null;
  pollCard.hidden = poll === null;
  if (!poll) return;

  if (poll.id !== currentPollId) {
    currentPollId = poll.id;
    myChoice = null;
    voteMessage.textContent = "";
  }

  const total = Object.values(results).reduce((sum, count) => sum + count, 0);
  pollQuestion.textContent = poll.question;
  pollStatus.textContent = poll.open
    ? `Sondage en cours, ${total} vote(s)`
    : `Sondage clos, résultats finaux (${total} vote(s))`;

  pollChoices.replaceChildren();
  for (const choice of poll.choices) {
    const count = results[choice];
    const percent = total === 0 ? 0 : Math.round((count / total) * 100);

    const item = document.createElement("li");
    const head = document.createElement("div");
    head.className = "choice-head";
    const label = document.createElement("span");
    label.textContent = `${choice} : ${count} (${percent} %)`;
    head.append(label);

    if (poll.open && !myChoice) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "primary";
      button.textContent = "Voter";
      button.addEventListener("click", () => vote(poll.id, choice));
      head.append(button);
    }
    if (choice === myChoice) {
      item.classList.add("mine");
      label.textContent += " · ton vote";
    }

    const bar = document.createElement("div");
    bar.className = "bar";
    const fill = document.createElement("div");
    fill.style.width = `${percent}%`;
    bar.append(fill);
    item.append(head, bar);

    pollChoices.append(item);
  }
}

function startTimer(secondsLeft) {
  clearInterval(timer);
  pollTimer.textContent = "";
  if (secondsLeft === null) return;

  const endsAt = Date.now() + secondsLeft * 1000;
  const tick = () => {
    const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    pollTimer.textContent = `Temps restant : ${left} s`;
  };
  tick();
  timer = setInterval(tick, 1000);
}

function vote(pollId, choice) {
  socket.emit("poll:vote", { pollId, choice }, (answer) => {
    voteMessage.textContent = answer.ok ? `Vote pris en compte : ${choice}` : answer.error;
    voteMessage.className = answer.ok ? "success" : "error";
    if (answer.ok) myChoice = choice;
  });
}

function joinRoom(room) {
  socket.emit("room:join", room, (answer) => {
    roomError.textContent = answer.ok ? "" : answer.error;
    if (answer.ok) setRoom(room);
  });
}

function getSessionId() {
  let sessionId = sessionStorage.getItem("sessionId");
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem("sessionId", sessionId);
  }
  return sessionId;
}

function showLogin(message) {
  loginError.textContent = message;
  loginForm.hidden = false;
  lobby.hidden = true;
  sessionStorage.removeItem("pseudo");
}

function connect(pseudo) {
  if (socket) socket.close();
  myPseudo = pseudo;
  socket = io(SERVER_URL, { auth: { pseudo, sessionId: getSessionId() } });

  socket.on("connect", () => {
    sessionStorage.setItem("pseudo", pseudo);
    loginError.textContent = "";
    connectionText.textContent = "";
    loginForm.hidden = true;
    lobby.hidden = false;
    me.textContent = pseudo;
    if (currentRoom) joinRoom(currentRoom);
  });

  socket.on("disconnect", () => {
    connectionText.textContent = "Connexion perdue, reconnexion en cours...";
  });

  socket.on("connect_error", (error) => {
    if (!socket.active) showLogin(error.message);
  });

  socket.on("host:message", ({ text }) => {
    hostMessage.textContent = `Message de l'animateur : ${text}`;
    hostMessage.hidden = false;
  });

  socket.on("poll:my-vote", ({ pollId, choice }) => {
    if (pollId !== currentPollId) return;
    myChoice = choice;
    renderPoll(lastPollState);
  });

  socket.on("rooms", renderRooms);
  socket.on("room:presence", renderPresence);
  socket.on("poll:state", (state) => {
    renderPoll(state);
    startTimer(state.secondsLeft);
  });
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  connect(pseudoInput.value.trim());
});

leaveButton.addEventListener("click", () => {
  socket.emit("room:leave", (answer) => {
    roomError.textContent = answer.ok ? "" : answer.error;
    if (answer.ok) setRoom(null);
  });
});

const savedPseudo = sessionStorage.getItem("pseudo");
if (savedPseudo) connect(savedPseudo);

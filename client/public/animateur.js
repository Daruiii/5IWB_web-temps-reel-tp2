const loginForm = document.getElementById("login");
const tokenInput = document.getElementById("token");
const loginError = document.getElementById("login-error");
const dashboard = document.getElementById("dashboard");
const pollForm = document.getElementById("poll-form");
const pollRoom = document.getElementById("poll-room");
const pollQuestion = document.getElementById("poll-question");
const pollDuration = document.getElementById("poll-duration");
const pollMessage = document.getElementById("poll-message");
const roomPanels = document.getElementById("room-panels");

let socket = null;
const panels = {};

function showMessage(element, answer, successText) {
  element.textContent = answer.ok ? successText : answer.error;
  element.className = answer.ok ? "success" : "error";
}

function renderRooms(rooms) {
  pollRoom.replaceChildren();
  roomPanels.replaceChildren();
  for (const room of rooms) {
    pollRoom.append(new Option(room, room));

    const panel = document.createElement("article");
    panel.className = "panel";
    const title = document.createElement("h3");
    title.textContent = room;
    const stats = document.createElement("p");
    stats.className = "stats";
    stats.textContent = "0 présent";
    const poll = document.createElement("div");
    poll.textContent = "Pas de sondage";
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "Clore le sondage";
    closeButton.hidden = true;
    closeButton.addEventListener("click", () => closePoll(room));
    const message = document.createElement("p");
    panel.append(title, stats, poll, closeButton, message);
    roomPanels.append(panel);
    panels[room] = { stats, poll, closeButton, message };
  }
}

function renderPollState({ room, poll, results }) {
  const panel = panels[room];
  if (!panel || !poll) return;

  const total = Object.values(results).reduce((sum, count) => sum + count, 0);
  const question = document.createElement("p");
  question.textContent = `${poll.question} (${poll.open ? "ouvert" : "clos"}, ${total} vote(s))`;
  const list = document.createElement("ul");
  for (const choice of poll.choices) {
    const item = document.createElement("li");
    item.textContent = `${choice} : ${results[choice]}`;
    list.append(item);
  }
  panel.poll.replaceChildren(question, list);
  panel.closeButton.hidden = !poll.open;
}

function renderStats({ room, pseudos, voted }) {
  const panel = panels[room];
  if (!panel) return;
  panel.stats.textContent = `${pseudos.length} présent(s), ${voted} ont voté`;
}

function closePoll(room) {
  socket.emit("poll:close", room, (answer) => {
    showMessage(panels[room].message, answer, "Sondage clos");
  });
}

function connect(token) {
  if (socket) socket.close();
  socket = io(`${SERVER_URL}/host`, { auth: { token } });

  socket.on("connect", () => {
    loginError.textContent = "";
    loginForm.hidden = true;
    dashboard.hidden = false;
  });

  socket.on("connect_error", (error) => {
    loginError.textContent = error.message;
  });

  socket.on("rooms", renderRooms);
  socket.on("poll:state", renderPollState);
  socket.on("room:stats", renderStats);
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  connect(tokenInput.value);
});

pollForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const choices = [...document.querySelectorAll(".poll-choice")].map((input) => input.value);
  const data = { room: pollRoom.value, question: pollQuestion.value, choices };
  if (pollDuration.value !== "") data.duration = Number(pollDuration.value);

  socket.emit("poll:open", data, (answer) => {
    showMessage(pollMessage, answer, `Sondage ouvert dans ${data.room}`);
    if (answer.ok) pollForm.reset();
  });
});

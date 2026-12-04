const loginForm = document.getElementById("login");
const tokenInput = document.getElementById("token");
const loginError = document.getElementById("login-error");
const dashboard = document.getElementById("dashboard");
const pollForm = document.getElementById("poll-form");
const pollRoom = document.getElementById("poll-room");
const pollQuestion = document.getElementById("poll-question");
const pollMessage = document.getElementById("poll-message");

let socket = null;

function showMessage(element, answer, successText) {
  element.textContent = answer.ok ? successText : answer.error;
  element.className = answer.ok ? "success" : "error";
}

function renderRooms(rooms) {
  pollRoom.replaceChildren();
  for (const room of rooms) {
    pollRoom.append(new Option(room, room));
  }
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
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  connect(tokenInput.value);
});

pollForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const choices = [...document.querySelectorAll(".poll-choice")].map((input) => input.value);
  const data = { room: pollRoom.value, question: pollQuestion.value, choices };

  socket.emit("poll:open", data, (answer) => {
    showMessage(pollMessage, answer, `Sondage ouvert dans ${data.room}`);
    if (answer.ok) pollForm.reset();
  });
});

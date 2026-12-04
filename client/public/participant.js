const loginForm = document.getElementById("login");
const pseudoInput = document.getElementById("pseudo");
const loginError = document.getElementById("login-error");
const lobby = document.getElementById("lobby");
const me = document.getElementById("me");
const roomsList = document.getElementById("rooms");
const roomInfo = document.getElementById("room-info");
const roomError = document.getElementById("room-error");
const leaveButton = document.getElementById("leave");

let socket = null;
let currentRoom = null;

function setRoom(room) {
  currentRoom = room;
  roomInfo.textContent = room ? `Tu es dans : ${room}` : "Choisis une salle.";
  leaveButton.hidden = !room;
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

function joinRoom(room) {
  socket.emit("join-room", room, (answer) => {
    roomError.textContent = answer.ok ? "" : answer.error;
    if (answer.ok) setRoom(room);
  });
}

function connect(pseudo) {
  if (socket) socket.close();
  socket = io(SERVER_URL, { auth: { pseudo } });

  socket.on("connect", () => {
    loginError.textContent = "";
    loginForm.hidden = true;
    lobby.hidden = false;
    me.textContent = pseudo;
  });

  socket.on("connect_error", (error) => {
    loginError.textContent = error.message;
  });

  socket.on("rooms", renderRooms);
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  connect(pseudoInput.value.trim());
});

leaveButton.addEventListener("click", () => {
  socket.emit("leave-room", (answer) => {
    roomError.textContent = answer.ok ? "" : answer.error;
    if (answer.ok) setRoom(null);
  });
});

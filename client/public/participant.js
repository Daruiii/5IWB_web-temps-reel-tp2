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

let socket = null;
let myPseudo = null;
let currentRoom = null;

function setRoom(room) {
  currentRoom = room;
  roomInfo.textContent = room ? `Tu es dans : ${room}` : "Choisis une salle.";
  leaveButton.hidden = !room;
  presenceBox.hidden = !room;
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

function joinRoom(room) {
  socket.emit("room:join", room, (answer) => {
    roomError.textContent = answer.ok ? "" : answer.error;
    if (answer.ok) setRoom(room);
  });
}

function connect(pseudo) {
  if (socket) socket.close();
  myPseudo = pseudo;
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
  socket.on("room:presence", renderPresence);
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

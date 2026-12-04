const loginForm = document.getElementById("login");
const pseudoInput = document.getElementById("pseudo");
const loginError = document.getElementById("login-error");
const lobby = document.getElementById("lobby");
const me = document.getElementById("me");

let socket = null;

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
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  connect(pseudoInput.value.trim());
});

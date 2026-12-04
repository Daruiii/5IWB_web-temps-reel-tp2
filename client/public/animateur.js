const loginForm = document.getElementById("login");
const tokenInput = document.getElementById("token");
const loginError = document.getElementById("login-error");
const dashboard = document.getElementById("dashboard");

let socket = null;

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
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  connect(tokenInput.value);
});

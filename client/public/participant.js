const statusText = document.getElementById("status");

const socket = io(SERVER_URL);

socket.on("connect", () => {
  statusText.textContent = "Connecté";
});

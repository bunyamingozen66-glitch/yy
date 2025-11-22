const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });

let players = {};
let foods = [];

function spawnFoods(n = 300) {
  for (let i = 0; i < n; i++) {
    foods.push({
      id: Math.random().toString(36).slice(2),
      x: Math.random() * 4000,
      y: Math.random() * 4000,
      mass: 10,
      color: "#7fb3ff"
    });
  }
}
spawnFoods(300);

function radius(m) { return Math.sqrt(m); }

wss.on("connection", ws => {
  const id = Math.random().toString(36).slice(2);

  players[id] = {
    id,
    x: 2000,
    y: 2000,
    mass: 550,
    ax: 0,
    ay: 0,
    name: "Oyuncu"
  };

  ws.send(JSON.stringify({ type: "init", id, foods }));

  ws.on("message", msg => {
    let data;
    try { data = JSON.parse(msg); } catch (err) { return; }

    if (data.type === "join") players[id].name = data.name;
    if (data.type === "input") { players[id].ax = data.ax; players[id].ay = data.ay; }
  });

  ws.on("close", () => { delete players[id]; });
});

setInterval(() => {
  for (const id in players) {
    const p = players[id];
    const speed = Math.max(0.6, 7 - radius(p.mass) * 0.03);
    p.x += p.ax * speed * 5;
    p.y += p.ay * speed * 5;
    p.x = Math.max(0, Math.min(4000, p.x));
    p.y = Math.max(0, Math.min(4000, p.y));

    for (let i = foods.length - 1; i >= 0; i--) {
      const f = foods[i];
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d < radius(p.mass)) { p.mass += 8; foods.splice(i, 1); }
    }

    if (foods.length < 150) spawnFoods(100);
  }

  const snap = { type: "snapshot", players: Object.values(players), foods };
  const packet = JSON.stringify(snap);

  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(packet);
  });

}, 40);

console.log("Server çalışıyor → ws://localhost:8080");

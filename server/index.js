const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});



app.use(express.static(path.join(__dirname, "../dist")));

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "../dist/index.html"));
});
io.on('connection', (socket) => {

  console.log('Cliente conectado:', socket.id);

  socket.on('join', (roomId) => {

    const room = io.sockets.adapter.rooms.get(roomId)
    const users = room ? [...room] : []

    socket.join(roomId)

    socket.emit("all-users", users)

    socket.to(roomId).emit("user-joined", socket.id)

  });

  socket.on('signal', ({ to, signal }) => {
    io.to(to).emit('signal', { from: socket.id, signal });
  });

  socket.on('disconnect', () => {

    console.log('Cliente desconectado:', socket.id);

    socket.broadcast.emit("user-left", socket.id)

  });

});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});

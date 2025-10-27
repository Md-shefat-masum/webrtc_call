const express = require('express');
const app = express();
const http = require('http').createServer(app); // HTTP
const path = require('path');
const io = require('socket.io')(http, {
  cors: { origin: "*", methods: ["GET","POST"] }
});

app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => res.render('index'));
app.get('/2', (req, res) => res.render('index2'));

const users = {};

io.on('connection', socket => {
  console.log('User connected:', socket.id);

  socket.on('join', name => { users[socket.id]=name; io.emit('users', users); });
  socket.on('disconnect', () => { delete users[socket.id]; io.emit('users', users); });
  socket.on('offer', data => io.to(data.target).emit('offer',{ from: socket.id, sdp: data.sdp }));
  socket.on('answer', data => io.to(data.target).emit('answer',{ from: socket.id, sdp: data.sdp }));
  socket.on('ice-candidate', data => io.to(data.target).emit('ice-candidate',{ from: socket.id, candidate: data.candidate }));
});

http.listen(3009, ()=>console.log("Server running on HTTP 3009"));

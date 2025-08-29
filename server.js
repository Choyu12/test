const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);

// ใช้ express.static เพื่อเสิร์ฟไฟล์ HTML, CSS, JS ในโฟลเดอร์ปัจจุบัน
app.use(express.static(__dirname));

let users = []; // เก็บข้อมูลผู้ใช้ออนไลน์

io.on('connection', (socket) => {
    // เมื่อมี user ใหม่เชื่อมต่อเข้ามา
    socket.on('new user', (data) => {
        socket.userData = data;
        users.push({ id: socket.id, ...data });
        
        // ส่งข้อความต้อนรับไปหา *เฉพาะ* user คนนั้น
        socket.emit('system message', `ยินดีต้อนรับ ${data.username} สู่ Coffee Chat!`);
        
        // ประกาศให้ *คนอื่นๆ* ทราบว่ามีคนใหม่เข้ามา
        socket.broadcast.emit('system message', `${data.avatar} ${data.username} ได้เข้าร่วมการสนทนา`);
        
        // อัปเดตรายชื่อผู้ใช้ให้ทุกคน
        io.emit('update users', users);
    });
    
    // เมื่อได้รับข้อความ
    socket.on('chat message', (msg) => {
        if (socket.userData) {
            // ส่งข้อความพร้อมข้อมูลผู้ส่งกลับไปให้ *ทุกคน*
            io.emit('chat message', {
                username: socket.userData.username,
                avatar: socket.userData.avatar,
                msg: msg
            });
        }
    });

    // เมื่อ user ตัดการเชื่อมต่อ
    socket.on('disconnect', () => {
        if (socket.userData) {
            users = users.filter(user => user.id !== socket.id);
            // ประกาศให้ *คนอื่นๆ* ทราบว่ามีคนออกไป
            io.emit('system message', `${socket.userData.avatar} ${socket.userData.username} ได้ออกจากการสนทนา`);
            // อัปเดตรายชื่อผู้ใช้ให้ทุกคน
            io.emit('update users', users);
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`☕️ Coffee Chat Server is running on http://localhost:${PORT}`);
});
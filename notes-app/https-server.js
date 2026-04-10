const express = require('express');
const https = require('https');
const fs = require('fs');
const path = require('path');
const socketIo = require('socket.io');
const webpush = require('web-push');
const bodyParser = require('body-parser');
const cors = require('cors');

// VAPID ключи (ваши)
const vapidKeys = {
    publicKey: 'BAMS2hmPz0l-ih_ETA_rtaOnZJPHTWYy154epw8jAb7_8I0L-wuVrG87pRM-Jotz_6yMFWBEvbMo61sf3773XeY',
    privateKey: 'XcobaVdzylXQBNJg4cZcndzgxsbsFe7V-bVLQKwoN6w'
};

webpush.setVapidDetails(
    'mailto:your-email@example.com',
    vapidKeys.publicKey,
    vapidKeys.privateKey
);

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, './')));

// Хранилища
let subscriptions = [];
const reminders = new Map();
let serverNotes = [];

// API для работы с заметками
app.get('/api/notes', (req, res) => {
    res.json(serverNotes);
});

app.post('/api/notes', (req, res) => {
    const { id, text, reminder } = req.body;
    const newNote = { id, text, reminder, createdAt: Date.now() };
    serverNotes.push(newNote);
    if (global.io) global.io.emit('notesUpdated', serverNotes);
    res.status(201).json(newNote);
});

app.delete('/api/notes/:id', (req, res) => {
    const id = parseInt(req.params.id);
    serverNotes = serverNotes.filter(note => note.id !== id);
    if (global.io) global.io.emit('notesUpdated', serverNotes);
    res.status(200).json({ message: 'Note deleted' });
});

app.post('/api/sync', (req, res) => {
    const clientNotes = req.body;
    const allNotes = [...serverNotes, ...clientNotes];
    const uniqueNotes = Array.from(new Map(allNotes.map(note => [note.id, note])).values());
    uniqueNotes.sort((a, b) => b.createdAt - a.createdAt);
    serverNotes = uniqueNotes;
    if (global.io) global.io.emit('notesUpdated', serverNotes);
    res.json(serverNotes);
});

// Чтение сертификатов (используем ваши файлы)
let sslOptions;
try {
    // Пробуем разные имена файлов
    if (fs.existsSync(path.join(__dirname, 'localhost.pem'))) {
        sslOptions = {
            key: fs.readFileSync(path.join(__dirname, 'localhost-key.pem')),
            cert: fs.readFileSync(path.join(__dirname, 'localhost.pem'))
        };
    } else if (fs.existsSync(path.join(__dirname, 'localhost+2.pem'))) {
        sslOptions = {
            key: fs.readFileSync(path.join(__dirname, 'localhost+2-key.pem')),
            cert: fs.readFileSync(path.join(__dirname, 'localhost+2.pem'))
        };
    } else {
        throw new Error('Сертификаты не найдены');
    }
    console.log('✅ Сертификаты загружены');
} catch (err) {
    console.error('❌ Ошибка загрузки сертификатов:', err.message);
    console.log('Сгенерируйте сертификаты командой: .\\mkcert.exe localhost 127.0.0.1 ::1');
    process.exit(1);
}

const httpsServer = https.createServer(sslOptions, app);
const io = socketIo(httpsServer, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

global.io = io;

io.on('connection', (socket) => {
    console.log('📱 Клиент подключён:', socket.id);
    socket.emit('notesUpdated', serverNotes);
    
    socket.on('newTask', (task) => {
        console.log('📝 Новая задача:', task.text);
        io.emit('taskAdded', task);
        const payload = JSON.stringify({
            title: 'Новая задача',
            body: task.text
        });
        subscriptions.forEach(sub => {
            webpush.sendNotification(sub, payload).catch(err => console.error('Push error:', err));
        });
    });
    
    socket.on('newReminder', (reminder) => {
        console.log('⏰ Новое напоминание:', reminder.text);
        const { id, text, reminderTime } = reminder;
        const delay = reminderTime - Date.now();
        if (delay <= 0) return;
        
        const timeoutId = setTimeout(() => {
            const payload = JSON.stringify({
                title: '!!! Напоминание',
                body: text,
                reminderId: id
            });
            subscriptions.forEach(sub => {
                webpush.sendNotification(sub, payload).catch(err => console.error('Push error:', err));
            });
            reminders.delete(id);
        }, delay);
        
        reminders.set(id, { timeoutId, text, reminderTime });
    });
    
    socket.on('disconnect', () => {
        console.log('📱 Клиент отключён:', socket.id);
    });
});

app.post('/subscribe', (req, res) => {
    subscriptions.push(req.body);
    console.log('✅ Новая push-подписка, всего:', subscriptions.length);
    res.status(201).json({ message: 'Подписка сохранена' });
});

app.post('/unsubscribe', (req, res) => {
    const { endpoint } = req.body;
    subscriptions = subscriptions.filter(sub => sub.endpoint !== endpoint);
    console.log('❌ Push-отписка, осталось:', subscriptions.length);
    res.status(200).json({ message: 'Подписка удалена' });
});

app.post('/snooze', (req, res) => {
    const reminderId = parseInt(req.query.reminderId, 10);
    if (!reminderId || !reminders.has(reminderId)) {
        return res.status(404).json({ error: 'Reminder not found' });
    }
    
    const reminder = reminders.get(reminderId);
    clearTimeout(reminder.timeoutId);
    
    const newDelay = 5 * 60 * 1000;
    const newTimeoutId = setTimeout(() => {
        const payload = JSON.stringify({
            title: '⏰ Напоминание отложено',
            body: reminder.text,
            reminderId: reminderId
        });
        subscriptions.forEach(sub => {
            webpush.sendNotification(sub, payload).catch(err => console.error('Push error:', err));
        });
        reminders.delete(reminderId);
    }, newDelay);
    
    reminders.set(reminderId, {
        timeoutId: newTimeoutId,
        text: reminder.text,
        reminderTime: Date.now() + newDelay
    });
    
    console.log('⏰ Напоминание отложено на 5 минут');
    res.status(200).json({ message: 'Reminder snoozed for 5 minutes' });
});

const PORT = 3443;
httpsServer.listen(PORT, () => {
    console.log(`\n🚀 =========================================`);
    console.log(`✅ HTTPS сервер успешно запущен!`);
    console.log(`🔗 Адрес: https://localhost:${PORT}`);
    console.log(`🔒 Сертификат: локальный (mkcert)`);
    console.log(`📝 Для установки PWA нажмите на значок в адресной строке`);
    console.log(`=========================================\n`);
});
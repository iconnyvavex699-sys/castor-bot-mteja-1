const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const P = require('pino');
const http = require('http');
http.createServer((req, res) => { res.writeHead(200); res.end('Castor Bot Mteja 1 Live'); }).listen(process.env.PORT || 3000, '0.0.0.0');

const ADMIN = '25569257505';
const PRICE = '3,000 TSh';
const PAY_NUMBER = '0699257505 (Airtel Money)';

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('session2');
    const sock = makeWASocket({ logger: P({ level: 'silent' }), auth: state, printQRInTerminal: false, browser: ['Castor Bot', 'Chrome', '1.0'] });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) { console.log('SCAN QR HII:'); console.log('https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=' + encodeURIComponent(qr)); }
        if (connection === 'close') { const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut; if (shouldReconnect) start(); }
        else if (connection === 'open') { console.log('✅ BOT IMEUNGANISHWA!'); }
    });
    // Pairing code itatoka hapa - subiri Logs
    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode(ADMIN);
                console.log('CODE YAKO:', code);
            } catch(e) { console.log('Pairing error:', e.message); }
        }, 3000);
    }
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        const msg = messages[0];
        if (!msg.message) return;
        if (msg.key.remoteJid === 'status@broadcast') {
            const sender = (msg.key.participant || msg.key.remoteJid || '').split('@')[0];
            try { await sock.readMessages([msg.key]); console.log('👀 Status IMEANGALIWA:', sender); await new Promise(r => setTimeout(r, 1000)); await sock.sendMessage(msg.key.remoteJid, { react: { text: '❤️', key: msg.key } }); console.log('❤️ Status IME-LIKEWA:', sender); } catch (e) { console.log('Status error:', e.message); }
            return;
        }
        const sender = msg.key.remoteJid;
        const senderNum = sender.split('@')[0];
        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase().trim();
        const isApprove = text.startsWith('.approve');
        if (msg.key.fromMe && !isApprove) return;
        if (text.includes('nataka bot') || text === 'price' || text === 'bei' || text.includes('bei ya bot') || text === 'buy' || text === 'nunua') {
            await sock.sendMessage(sender, { text: `🤖 *CASTOR BOT - BEI*\n\n💰 Bei: *${PRICE}* tu\n\n📱 Lipa kwa:\nAirtel Money: *${PAY_NUMBER}*\n\nBaada ya kulipa, tuma screenshot hapa ✅` });
            await sock.sendMessage(ADMIN + '@s.whatsapp.net', { text: `🔔 *MTEJA MPYA ANATAKA BOT*\n\nNamba: ${senderNum}\n\nUkishalipwa, tuma:\n.approve ${senderNum}` });
            return;
        }
        if (isApprove) {
            if (senderNum !== ADMIN && !msg.key.fromMe) { await sock.sendMessage(sender, { text: '❌ Wewe sio admin.' }); return; }
            const target = text.split(' ')[1];
            if (!target) { await sock.sendMessage(sender, { text: 'Tumia hivi: .approve 2557xxxxxx' }); return; }
            await sock.sendMessage(target + '@s.whatsapp.net', { text: `✅ *UMETHIBITISHWA!*\n\nMalipo yako ya ${PRICE} yamepokelewa.\nAdmin atakuunganishia Castor Bot sasa ✅` });
            await sock.sendMessage(sender, { text: `✅ Umem-approve ${target}.` });
            return;
        }
        if (text === 'hi' || text === 'hello') { await sock.sendMessage(sender, { text: 'Safi! Castor Bot iko online ✅\n\nAndika *nataka bot* kujua bei 👀' }); }
    });
}
start();

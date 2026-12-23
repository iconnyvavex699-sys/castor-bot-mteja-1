const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const OWNER = '255699257505@s.whatsapp.net';
const VIP = [
    '255699257505@s.whatsapp.net',
    '255699387929@s.whatsapp.net',
    '255740778976@s.whatsapp.net',
    '255655495572@s.whatsapp.net'
];
const EMOJIS = ['🩷','💛','💚','🩵','✌️','✊🏻','🫵','👊','🔥'];

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        browser: ['Castor Bot', 'Chrome', '1.0']
    });
    sock.ev.on('creds.update', saveCreds);

    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            const code = await sock.requestPairingCode('255699257505');
            console.log('CODE YAKO: ' + code);
        }, 3000);
    }

    sock.ev.on('connection.update', (u) => {
        if (u.connection === 'open') console.log('BOT IMEUNGANISHWA!');
        if (u.connection === 'close' && u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) start();
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        for (const m of messages) {

            // ===== AUTO STATUS VIEWER + AUTO LIKE - HAPA NDIPO MPYA =====
            if (m.key.remoteJid === 'status@broadcast') {
                try {
                    await sock.readMessages([m.key]);
                    const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
                    setTimeout(async () => {
                        try {
                            await sock.sendMessage('status@broadcast', { react: { text: emoji, key: m.key } });
                            console.log('Status viewed + liked: ' + emoji);
                        } catch (e) {}
                    }, 8000);
                } catch (e) {}
                continue;
            }
            // ===== MWISHO WA AUTO STATUS =====

            if (!m.message || m.key.fromMe) continue;
            const from = m.key.remoteJid;
            const sender = m.key.participant || from;
            const text = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
            const cmd = text.toLowerCase();
            const isVIP = VIP.includes(sender) || VIP.includes(from);
            const isOwner = sender === OWNER || from === OWNER;

            if (cmd === '.menu') {
                if (!isVIP) { await sock.sendMessage(from, { text: '🔒 Bot hii ni ya VIP tu.\nBei: 3000 TZS\nAndika .pay' }); continue; }
                await sock.sendMessage(from, { text: 'CASTOR BOT\n\n.menu - Menu\n.ping - Ping\n.owner - Owner\n.pay - Kulipa 3000\n.add - Kuomba kuongezwa' });
            }
            else if (cmd === '.ping') { await sock.sendMessage(from, { text: 'Pong! Niko hai!' }); }
            else if (cmd === '.owner') { await sock.sendMessage(from, { text: 'Owner: Castor - 255699257505' }); }
            else if (cmd === '.pay') { await sock.sendMessage(from, { text: '💰 LIPA 3000\nAirtel Money: 0699257505 (Castor Kisweswe)\nBaada ya kulipa, tuma screenshot kwa Owner.' }); }
            else if (cmd === '.add') {
                if (isVIP) { await sock.sendMessage(from, { text: '✅ Wewe ni VIP tayari!' }); }
                else { await sock.sendMessage(from, { text: '🔒 Lipa 3000 kwanza. Andika .pay' }); await sock.sendMessage(OWNER, { text: '📩 Mtu anataka ku-addiwa: ' + sender }); }
            }
            else if (cmd.startsWith('.approve ')) {
                if (!isOwner) { await sock.sendMessage(from, { text: '❌ Wewe si Owner!' }); continue; }
                const num = cmd.replace('.approve ', '').replace(/[^0-9]/g, '') + '@s.whatsapp.net';
                if (!VIP.includes(num)) VIP.push(num);
                await sock.sendMessage(from, { text: '✅ Nimemruhusu: ' + num });
                await sock.sendMessage(num, { text: '✅ Umekubaliwa! Andika .menu' });
            }
        }
    });
}
start();
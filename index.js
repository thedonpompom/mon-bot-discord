require('dotenv').config();

const { Client, GatewayIntentBits } = require('discord.js');
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./production.db');

db.run(`
CREATE TABLE IF NOT EXISTS production (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee TEXT,
    quantity INTEGER,
    item TEXT,
    date TEXT
)
`);

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

client.once('clientReady', () => {
    console.log(`Connecté : ${client.user.tag}`);
});

client.on('messageCreate', (message) => {

    // Ignore les messages normaux
    if (!message.embeds.length) return;

    const embed = message.embeds[0];

    console.log("EMBED REÇU");

    // DEBUG
    console.log(embed.data);

    // Nom employé
    const employee =
        embed.data.title ||
        embed.data.author?.name ||
        "Unknown";

    // Description
    const description =
        embed.data.description || "";

    // Cherche le craft
    const match = description.match(/Crafted\\s+(\\d+)x\\s+([a-zA-Z0-9_]+)/i);

    if (!match) {
        console.log("Aucun craft trouvé");
        return;
    }

    const quantity = parseInt(match[1]);
    const item = match[2];

    const date = new Date().toISOString();

    db.run(
        `INSERT INTO production (employee, quantity, item, date)
         VALUES (?, ?, ?, ?)`,
        [employee, quantity, item, date]
    );

    console.log(`${employee} → ${quantity}x ${item}`);
});

client.on('messageCreate', (message) => {

    if (message.content === '!today') {

        db.all(`
        SELECT employee, SUM(quantity) as total
        FROM production
        WHERE DATE(date) = DATE('now')
        GROUP BY employee
        ORDER BY total DESC
        `, (err, rows) => {

            let response = '**Production aujourd’hui**\\n\\n';

            rows.forEach(row => {
                response += `${row.employee} : ${row.total}\\n`;
            });

            message.channel.send(response);
        });
    }
});

client.login(process.env.TOKEN);
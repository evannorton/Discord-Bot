const { Client } = require("discord.js");
const { config } = require("dotenv");

config();

const roleIDs = {
    streamNotifications: "576866834897436703"
};

const selfDestruct = (message) => {
    const { content } = message;
    let i = 5;
    const interval = setInterval(async () => {
        if (i === 0) {
            clearInterval(interval);
            await message.delete();
        }
        else {
            await message.edit(`${content}\nThis message will self-destruct in ${i} second${i === 1 ? "" : "s"}.`);
        }
        i--;
    }, 1000);
};

const client = new Client;

client.on("ready", () => {
    console.log(`Logged in as ${client.user.tag}!`);
});

client.on("message", async (message) => {
    switch (message.content) {
        case "!sn":
            const hasRole = message.member.roles.cache.has(roleIDs.streamNotifications);
            if (hasRole) {
                await message.member.roles.remove(roleIDs.streamNotifications);
            }
            else {
                await message.member.roles.add(roleIDs.streamNotifications);
            }
            await message.delete();
            selfDestruct(await message.channel.send(`${message.member.displayName} has toggled stream notifications ${hasRole ? "off" : "on"}.`));
    }
});

client.login(process.env.token);
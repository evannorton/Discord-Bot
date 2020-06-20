const { Client } = require("discord.js");
const { config } = require("dotenv");
const fetch = require('node-fetch');

config();

const roleIDs = {
    streamNotifications: "576866834897436703"
};

const client = new Client;

client.on("ready", () => {
    console.log(`Logged in as ${client.user.tag}!`);
});

client.on("message", async (message) => {
    switch (message.content) {
        case "!silktime":
            const lastPostDate = new Date((await (await fetch("http://silkgames.com/blog/wp-json/wp/v2/posts")).json())[0].date);
            const now = new Date;
            const days = Math.floor((now.getTime() - lastPostDate.getTime()) / (1000 * 3600 * 24));
            await message.channel.send(`It has been ${days} days since the last official Silk Games blog post.`);
            break;
        case "!sn":
            const hasRole = message.member.roles.cache.has(roleIDs.streamNotifications);
            if (hasRole) {
                await message.member.roles.remove(roleIDs.streamNotifications);
            }
            else {
                await message.member.roles.add(roleIDs.streamNotifications);
            }
            await message.channel.send(`${message.member.displayName} has toggled stream notifications ${hasRole ? "off" : "on"}.`);
            break;
    }
});

client.login(process.env.token);
const { Client, Intents } = require("discord.js");
const { config } = require("dotenv");
const fetch = require('node-fetch');

config();

const guildIDs = {
    retrommo: "543159733821898773"
};

const channelIDs = {
    cya: "795901972673986560",
    moderatorsText: "630936005360222218",
    moderatorsVoice: "705127195483570237"
};

const roleIDs = {
    patreonPatron: "750219394138898542",
    serverBooster: "676649510566363138",
    streamNotifications: "576866834897436703",
    supporter: "768130059944067072",
    twitchSubscriber: "723171903061360650"
};

const userIDs = {
    discordWizard: "576868965306073090"
};

const client = new Client({
    ws: {
        intents: new Intents([
            Intents.NON_PRIVILEGED, // include all non-privileged intents, would be better to specify which ones you actually need
            "GUILD_MEMBERS", // lets you request guild members (i.e. fixes the issue)
        ])
    }
});

client.on("ready", () => {
    console.log(`Logged in as ${client.user.tag}!`);
    setInterval(() => {
        client.guilds.cache.get(guildIDs.retrommo).members.fetch().then((members) => {
            members.forEach((member) => {
                const isSupporter = member.roles.cache.has(roleIDs.patreonPatron) || member.roles.cache.has(roleIDs.serverBooster) || member.roles.cache.has(roleIDs.twitchSubscriber);
                const hasRole = member.roles.cache.has(roleIDs.supporter);
                if (isSupporter && hasRole === false) {
                    member.roles.add(roleIDs.supporter).catch((e) => {
                        console.log(e);
                    });
                }
                else if (isSupporter === false && hasRole) {
                    member.roles.remove(roleIDs.supporter).catch((e) => {
                        console.log(e);
                    });
                }
            });
        }).catch((e) => {
            console.log(e);
        });
    }, 60000);
});

client.on("guildMemberRemove", (member) => {
    const phrases = [
        "I didn't like them much anyway.",
        "Good riddance.",
        "Finally.",
        "I'm sure they'll be back soon.",
        "I guess I'll just go fuck myself.",
        "I cry.",
        "I don't miss them.",
        "Boop.",
        "I miss them.",
        "I will have forgotten about them by next week.",
        "Poggers.",
        "That is not very poggers.",
        `${member.user.tag} is not Blossom.`,
        "Let's talk shit about them.",
        "Noob.",
        "It's all Evan's fault.",
        "Party!!",
        "Ripperoni.",
        "F.",
        "Goodbye, my kitten.",
        "UwU.",
        "Wide paladin cries."
    ];
    client.channels.cache.get(channelIDs.cya).send(`${member.user.tag} has left the server.`);
});

client.on("message", async (message) => {
    if (message.content.indexOf("!clear") === 0) {
        if (message.member.hasPermission("MANAGE_MESSAGES")) {
            const arg = message.content.substring(7);
            const amount = parseInt(arg);
            const messages = await message.channel.messages.fetch();
            if (isNaN(amount) || amount <= 0) {
                client.channels.cache.get(channelIDs.moderatorsText).send(`${message.author.toString()} executed the \`!clear\` command with an invalid amount: \`${arg}\`.`);
            }
            else if (amount > messages.size) {
                client.channels.cache.get(channelIDs.moderatorsText).send(`${message.author.toString()} attempted to deleted the last ${amount} messages from the "${message.channel.toString()}" channel using the \`!clear\` command, but the maximum amount messages that can be deleted with one command is ${messages.size}.`);
            }
            else {
                let i = 0;
                const discordWizardMessages = [];
                messages.forEach((message, key) => {
                    if (i <= amount) {
                        if (message.member.id === userIDs.discordWizard) {
                            discordWizardMessages.push(message);
                        }
                        else {
                            message.delete();
                        }
                    }
                    i++;
                });
                const pieces = [`${message.author.toString()} deleted the last ${amount} ${amount === 1 ? "message" : "messages"} from the ${message.channel.toString()} channel using the \`!clear\` command`];
                if (discordWizardMessages.length > 0) {
                    pieces.push(`, excluding ${discordWizardMessages.length} messages from ${client.users.cache.get(userIDs.discordWizard).toString()}.`);
                }
                else {
                    pieces.push(".");
                }
                client.channels.cache.get(channelIDs.moderatorsText).send(pieces.join(""));
            }
        }
    }
//     else {
//         switch (message.content) {
//             case "!silktime":
//                 const lastPostDate = new Date((await (await fetch("http://silkgames.com/blog/wp-json/wp/v2/posts")).json())[0].date);
//                 const now = new Date;
//                 const days = Math.floor((now.getTime() - lastPostDate.getTime()) / (1000 * 3600 * 24));
//                 await message.channel.send(`It has been ${days} ${days === 1 ? "day" : "days"} since the last official Silk Games blog post.`);
//                 break;
//             case "!sn":
//                 const hasRole = message.member.roles.cache.has(roleIDs.streamNotifications);
//                 if (hasRole) {
//                     await message.member.roles.remove(roleIDs.streamNotifications);
//                 }
//                 else {
//                     await message.member.roles.add(roleIDs.streamNotifications);
//                 }
//                 await message.channel.send(`${message.author.toString()} has toggled stream notifications ${hasRole ? "off" : "on"}.`);
//                 break;
//         }
//     }
});

client.login(process.env.token);

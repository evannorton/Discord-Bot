require("dotenv").config();

const app = async () => {

    const { Client, Intents } = require("discord.js");
    const { DataTypes, Sequelize } = require("sequelize");
    const { SequelizeAuto } = require("sequelize-auto");
    const Stripe = require("stripe");
    const { join } = require("path");
    const { readdirSync } = require("fs");

    const guildIDs = {
        retrommo: "543159733821898773"
    };

    const channelIDs = {
        cya: "795901972673986560",
        moderatorsText: "630936005360222218",
        moderatorsVoice: "705127195483570237",
        moderatorsCommands: "802454387623985164"
    };

    const roleIDs = {
        gameSubscriber: "841592114383290417",
        patreonPatron: "750219394138898542",
        serverBooster: "676649510566363138",
        streamNotifications: "576866834897436703",
        supporter: "768130059944067072",
        twitchSubscriber: "1034718169388040212"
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

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2020-08-27" });

    const sequelizeOptions = {
        dialect: "mysql",
        host: process.env.DB_HOST,
        logging: false
    };

    const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS, sequelizeOptions);

    const auto = new SequelizeAuto(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS, sequelizeOptions);

    await auto.run();

    readdirSync(join("models")).forEach((model) => {
        require(`./models/${model}`)(sequelize, DataTypes);
    });

    client.on("ready", async () => {
        console.log(`Logged in as ${client.user.tag}!`);
        const intervalFunc = async () => {
            const members = await client.guilds.cache.get(guildIDs.retrommo).members.fetch();
            for (const [, member] of members) {
                const user = await sequelize.models["users"].findOne({
                    where: {
                        discordID: member.id
                    }
                });
                let shouldHaveRole = false;
                if (user !== null && user.customerID !== null) {
                    const res = await stripe.subscriptions.list({
                        customer: user.customerID,
                        status: "all"
                    })
                    const subscriptions = res.data.filter((sub) => sub.status === "active" || sub.status === "past_due").sort((sub1, sub2) => sub2.current_period_end - sub1.current_period_end);
                    if (subscriptions.length > 0 && subscriptions[0].status !== "past_due") {
                        const end = subscriptions[0].current_period_end * 1000;
                        const now = Date.now();
                        if (end > now) {
                            shouldHaveRole = true;
                        }
                    }
                }
                const hasGameSubscriberRole = member.roles.cache.has(roleIDs.gameSubscriber);
                if (hasGameSubscriberRole && shouldHaveRole === false) {
                    member.roles.remove(roleIDs.gameSubscriber).catch((e) => {
                        console.log(e);
                    });
                }
                else if (hasGameSubscriberRole === false && shouldHaveRole) {
                    member.roles.add(roleIDs.gameSubscriber).catch((e) => {
                        console.log(e);
                    });
                }
                const isSupporter = member.roles.cache.has(roleIDs.patreonPatron) || member.roles.cache.has(roleIDs.serverBooster) || member.roles.cache.has(roleIDs.twitchSubscriber) || member.roles.cache.has(roleIDs.gameSubscriber);
                const hasSupporterRole = member.roles.cache.has(roleIDs.supporter);
                if (isSupporter && hasSupporterRole === false) {
                    member.roles.add(roleIDs.supporter).catch((e) => {
                        console.log(e);
                    });
                }
                else if (isSupporter === false && hasSupporterRole) {
                    member.roles.remove(roleIDs.supporter).catch((e) => {
                        console.log(e);
                    });
                }
            };
        };
        intervalFunc();
        setInterval(intervalFunc, 300000);
    });

    client.on("guildMemberRemove", (member) => {
        client.channels.cache.get(channelIDs.cya).send(`${member.user.tag} has left the server.`);
    });

    client.on("message", async (message) => {
        if (message.content.indexOf("!clear") === 0) {
            if (message.member.hasPermission("MANAGE_MESSAGES")) {
                const arg = message.content.substring(7);
                const amount = parseInt(arg);
                const messages = await message.channel.messages.fetch();
                if (isNaN(amount) || amount <= 0) {
                    client.channels.cache.get(channelIDs.moderatorsCommands).send(`${message.author.toString()} executed the \`!clear\` command with an invalid amount: \`${arg}\`.`);
                }
                else if (amount > messages.size) {
                    client.channels.cache.get(channelIDs.moderatorsCommands).send(`${message.author.toString()} attempted to deleted the last ${amount} messages from the "${message.channel.toString()}" channel using the \`!clear\` command, but the maximum amount messages that can be deleted with one command is ${messages.size}.`);
                }
                else {
                    let i = 0;
                    const discordWizardMessages = [];
                    messages.forEach((message) => {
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
                    client.channels.cache.get(channelIDs.moderatorsCommands).send(pieces.join(""));
                }
            }
        }
    });
    client.login(process.env.TOKEN);
};

app();

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});
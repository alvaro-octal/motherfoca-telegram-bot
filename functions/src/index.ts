import { Context, Telegraf } from 'telegraf';
import * as logger from 'firebase-functions/logger';
import { onRequest } from 'firebase-functions/v2/https';
import { AbstractCommand } from './commands/abstract.command';
import { StartCommand } from './commands/start.command';
import { EspaletCommand } from './commands/espalet.command';
import { BelaguaCommand } from './commands/belagua.command';
import { CandanchuCommand } from './commands/candanchu.command';
import { FormigalCommand } from './commands/formigal.command';
import { defineString } from 'firebase-functions/params';
import { IdCommand } from './commands/id.command';

let bot: Telegraf;

function init(): Telegraf {
    if (bot) {
        return bot;
    }

    bot = new Telegraf(defineString('TELEGRAM_TOKEN').value(), {
        telegram: {
            webhookReply: false,
        },
    });

    bot.catch(async (err, ctx: Context): Promise<void> => {
        logger.error('[Bot] Error', err);
        await ctx.reply(`Encountered an error for ${ctx.updateType}`);
    });

    const commands: AbstractCommand[] = [
        new StartCommand(),
        new EspaletCommand(),
        new BelaguaCommand(),
        new CandanchuCommand(),
        new FormigalCommand(),
        new IdCommand(),
    ];

    for (const command of commands) {
        bot.command(command.name, (ctx: Context): Promise<void> => command.invoke(ctx));
    }

    return bot;
}

export const webhook = onRequest({ region: 'europe-west6' }, async (req, res) => {
    const bot: Telegraf = init();

    try {
        await bot.handleUpdate(req.body);
    } finally {
        if (!res.headersSent) {
            res.status(200).send('ok');
        }
    }
});

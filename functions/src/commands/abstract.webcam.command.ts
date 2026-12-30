import * as logger from 'firebase-functions/logger';
import { Context } from 'telegraf';
import { InputMediaPhoto } from 'telegraf/types';
import { AbstractCommand } from './abstract.command';

const CHAT_ACTION_INTERVAL_MS = 4000;

export abstract class AbstractWebcamCommand extends AbstractCommand {
    protected static readonly MAX_MEDIA_GROUP_SIZE = 10;
    protected static readonly MAX_CAPTION_LENGTH = 1024;

    protected abstract fetchPhotos(): Promise<InputMediaPhoto[]>;

    async invoke(ctx: Context): Promise<void> {
        await this.withChatAction(ctx, 'upload_photo', async (): Promise<void> => {
            const photos: InputMediaPhoto[] = (await this.fetchPhotos()).slice(
                0,
                AbstractWebcamCommand.MAX_MEDIA_GROUP_SIZE,
            );

            if (photos.length === 0) {
                await ctx.reply('No se han encontrado webcams disponibles en este momento.');
                return;
            }

            if (photos.length === 1) {
                await ctx.replyWithPhoto(photos[0].media, { caption: photos[0].caption });
            } else {
                await ctx.replyWithMediaGroup(photos);
            }
        });
    }

    protected async withChatAction(
        ctx: Context,
        action: Parameters<Context['sendChatAction']>[0],
        task: () => Promise<void>,
    ): Promise<void> {
        await ctx.sendChatAction(action);

        const interval: ReturnType<typeof setInterval> = setInterval(() => {
            void ctx.sendChatAction(action).catch((err) => {
                logger.warn('[Bot] Failed to refresh chat action', err);
            });
        }, CHAT_ACTION_INTERVAL_MS);

        try {
            await task();
        } finally {
            clearInterval(interval);
        }
    }

    protected cleanText(raw: string): string {
        return this.decodeHtmlEntities(raw.replace(/<[^>]+>/g, ''))
            .replace(/\s+/g, ' ')
            .trim();
    }

    protected decodeHtmlEntities(value: string): string {
        const namedEntities: Record<string, string> = {
            amp: '&',
            lt: '<',
            gt: '>',
            quot: '"',
            apos: '\'',
            acute: '´',
            nbsp: ' ',
            aacute: 'á',
            agrave: 'à',
            acirc: 'â',
            eacute: 'é',
            egrave: 'è',
            ecirc: 'ê',
            iacute: 'í',
            igrave: 'ì',
            icirc: 'î',
            oacute: 'ó',
            ograve: 'ò',
            ocirc: 'ô',
            uacute: 'ú',
            ugrave: 'ù',
            ucirc: 'û',
            Aacute: 'Á',
            Eacute: 'É',
            Iacute: 'Í',
            Oacute: 'Ó',
            Uacute: 'Ú',
            ntilde: 'ñ',
            Ntilde: 'Ñ',
            uuml: 'ü',
            Uuml: 'Ü',
            ccedil: 'ç',
            Ccedil: 'Ç',
            iexcl: '¡',
            iquest: '¿',
            ordm: 'º',
            ordf: 'ª',
        };

        return value
            .replace(/&#x([0-9a-f]+);/gi, (_, hex: string): string => String.fromCodePoint(parseInt(hex, 16)))
            .replace(/&#(\d+);/g, (_, code: string): string => String.fromCodePoint(Number(code)))
            .replace(/&([a-z]+);/gi, (match, name: string): string => namedEntities[name] ?? match);
    }
}

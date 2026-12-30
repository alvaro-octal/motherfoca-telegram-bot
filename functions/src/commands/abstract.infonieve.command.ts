import * as logger from 'firebase-functions/logger';
import { InputMediaPhoto } from 'telegraf/types';
import { AbstractWebcamCommand } from './abstract.webcam.command';

const IMAGE_FETCH_TIMEOUT_MS = 10000;

interface WebcamEntry {
    url: string;
    caption: string;
}

export abstract class AbstractInfonieveCommand extends AbstractWebcamCommand {
    protected abstract readonly pageUrl: string;

    protected async fetchPhotos(): Promise<InputMediaPhoto[]> {
        const response: Response = await fetch(this.pageUrl);
        if (!response.ok) {
            throw new Error(`Failed to fetch webcams from infonieve (${response.status})`);
        }

        const body: string = await response.text();
        const entries: WebcamEntry[] = this.extractEntries(body).slice(
            0,
            AbstractWebcamCommand.MAX_MEDIA_GROUP_SIZE,
        );

        const downloads = await Promise.allSettled(
            entries.map(async (entry, index): Promise<InputMediaPhoto> => {
                const source: Buffer = await this.downloadImage(entry.url);
                return {
                    type: 'photo',
                    media: { source, filename: `webcam-${index + 1}.jpg` },
                    caption: entry.caption,
                };
            }),
        );

        const photos: InputMediaPhoto[] = [];
        downloads.forEach((result, index) => {
            if (result.status === 'fulfilled') {
                photos.push(result.value);
            } else {
                logger.warn(`[${this.name}] Failed to download webcam image`, {
                    url: entries[index].url,
                    error: result.reason instanceof Error ? result.reason.message : String(result.reason),
                });
            }
        });

        return photos;
    }

    private extractEntries(html: string): WebcamEntry[] {
        const entries: WebcamEntry[] = [];
        const seen = new Set<string>();
        const imgTags = html.match(/<img\b[^>]*\bclass="[^"]*\bwebcam\b[^"]*"[^>]*>/gi) ?? [];

        for (const tag of imgTags) {
            const srcMatch = tag.match(/\bsrc="([^"]+)"/i);
            if (!srcMatch) {
                continue;
            }

            const url: string = new URL(this.decodeHtmlEntities(srcMatch[1]), this.pageUrl).toString();
            if (seen.has(url)) {
                continue;
            }
            seen.add(url);

            const altMatch = tag.match(/\balt="([^"]*)"/i);
            const title: string = altMatch ? this.cleanText(altMatch[1]) : 'Webcam';
            const caption: string = (title || 'Webcam').slice(0, AbstractWebcamCommand.MAX_CAPTION_LENGTH);

            entries.push({ url, caption });
        }

        return entries;
    }

    private async downloadImage(url: string): Promise<Buffer> {
        const response: Response = await fetch(url, { signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS) });
        if (!response.ok) {
            throw new Error(`Image request failed (${response.status})`);
        }

        const buffer: Buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.length === 0) {
            throw new Error('Empty image response');
        }

        const contentType: string = response.headers.get('content-type') ?? '';
        const isImage: boolean = contentType.startsWith('image/') || this.hasImageMagicBytes(buffer);
        if (!isImage) {
            throw new Error(`Unexpected content-type: ${contentType}`);
        }

        return buffer;
    }

    private hasImageMagicBytes(buffer: Buffer): boolean {
        if (buffer.length < 4) {
            return false;
        }
        const isJpeg: boolean = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const isPng: boolean = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
        const isGif: boolean = buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
        return isJpeg || isPng || isGif;
    }
}

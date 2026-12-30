import { InputMediaPhoto } from 'telegraf/types';
import { AbstractWebcamCommand } from './abstract.webcam.command';

const METEOBLUE_URL = 'https://www.meteoblue.com/es/tiempo/webcams/el-portalet_francia_2985746';

export class EspaletCommand extends AbstractWebcamCommand {
    readonly name: string = 'espalet';

    protected async fetchPhotos(): Promise<InputMediaPhoto[]> {
        const response: Response = await fetch(METEOBLUE_URL);
        if (!response.ok) {
            throw new Error(`Failed to fetch webcams from meteoblue (${response.status})`);
        }

        const body: string = await response.text();
        return this.extractPhotos(body);
    }

    private extractPhotos(html: string): InputMediaPhoto[] {
        const photos: InputMediaPhoto[] = [];
        const seen = new Set<string>();
        const sections: string[] = html.split(/<div[^>]+class="[^"]*\bwebcam-container\b[^"]*"[^>]*>/i).slice(1);

        for (const section of sections) {
            const hrefMatch = section.match(/class="webcam-img"[^>]*href="(https:\/\/imgproxy\.windy\.com\/[^"]+)"/i);
            if (!hrefMatch) {
                continue;
            }

            const media: string = this.decodeHtmlEntities(hrefMatch[1]);
            if (seen.has(media)) {
                continue;
            }
            seen.add(media);

            const titleMatch = section.match(/class="title webcam-city"[^>]*title="([^"]*)"/i);
            const updateMatch = section.match(/class="last-update"[^>]*>([\s\S]*?)<\/span>/i);
            const distanceMatch = section.match(/class="distance"[^>]*>([\s\S]*?)<\/span>/i);

            const title: string = titleMatch ? this.cleanText(titleMatch[1]) : 'Webcam';
            const details: string[] = [
                updateMatch ? this.cleanText(updateMatch[1]) : '',
                distanceMatch ? this.cleanText(distanceMatch[1]) : '',
            ].filter(Boolean);

            const rawCaption: string = details.length > 0 ? `${title} (${details.join(' · ')})` : title;
            const caption: string = rawCaption.slice(0, AbstractWebcamCommand.MAX_CAPTION_LENGTH);

            photos.push({
                type: 'photo',
                media,
                caption,
            });
        }

        return photos;
    }
}

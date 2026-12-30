import { AbstractInfonieveCommand } from './abstract.infonieve.command';

export class CandanchuCommand extends AbstractInfonieveCommand {
    readonly name: string = 'candanchu';
    protected readonly pageUrl: string = 'https://www.infonieve.es/espacio-nordico/candanchu-nordico/webcams/';
}

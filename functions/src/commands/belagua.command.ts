import { AbstractInfonieveCommand } from './abstract.infonieve.command';

export class BelaguaCommand extends AbstractInfonieveCommand {
    readonly name: string = 'belagua';
    protected readonly pageUrl: string = 'https://www.infonieve.es/espacio-nordico/larra-belagua/webcams/';
}

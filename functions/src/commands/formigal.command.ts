import { AbstractInfonieveCommand } from './abstract.infonieve.command';

export class FormigalCommand extends AbstractInfonieveCommand {
    readonly name: string = 'formigal';
    protected readonly pageUrl: string = 'https://www.infonieve.es/estacion-esqui/formigal/webcams/';
}

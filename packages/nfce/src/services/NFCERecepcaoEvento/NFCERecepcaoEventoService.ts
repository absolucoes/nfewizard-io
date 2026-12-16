/*
 * This file is part of NFeWizard-io.
 * 
 * NFeWizard-io is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * NFeWizard-io is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with NFeWizard-io. If not, see <https://www.gnu.org/licenses/>.
 */
import { AxiosInstance, AxiosResponse } from 'axios';
<<<<<<< HEAD
import { Environment, Utility, XmlBuilder, BaseNFE, ehEventoEconf, nomeDoEventoEconf, descEventoEconf, NFE_SchemaValidate, schemaDoLoteEconf, validarTamanhoDoLote } from '@nfewizard/shared';
=======
import { Environment, Utility, XmlBuilder, BaseNFE, formatarDetEventoVinculacaoPagamento } from '@nfewizard/shared';
>>>>>>> a3e0b1caf241aa7ac84ec7224a36e105daf4df3e
import { EventoNFe, GenericObject, TipoEvento } from '@nfewizard/types/nfe';
import { GerarConsultaImpl, NFERecepcaoEventoServiceImpl, SaveFilesImpl } from '@nfewizard/types/shared';
import { logger } from '@nfewizard/shared';
import { Agent } from 'http';

export class NFCERecepcaoEventoService extends BaseNFE implements NFERecepcaoEventoServiceImpl {
    tpEvento: string;
    modelo?: string;
    xmlEventosNacionais: string[];
    xmlEventosRegionais: string[];
    xMotivoPorEvento: any[];

    constructor(environment: Environment, utility: Utility, xmlBuilder: XmlBuilder, axios: AxiosInstance, saveFiles: SaveFilesImpl, gerarConsulta: GerarConsultaImpl) {
        super(environment, utility, xmlBuilder, 'RecepcaoEvento', axios, saveFiles, gerarConsulta);
        this.tpEvento = '';
        this.modelo = 'NFCe';
        this.xmlEventosNacionais = [];
        this.xmlEventosRegionais = [];
        this.xMotivoPorEvento = [];
    }

    /**
     * Monta o detEvento na ordem que o XSD exige. O cancelamento comum (110111) segue como veio; o
     * cancelamento por substituição (110112) tem grupo próprio (e110112_v1.00.xsd), em que a ordem dos
     * campos é parte do leiaute e `descEvento`, sem acento, e `tpAutor` 1 são os únicos valores aceitos.
     */
    private montarDetEvento(tpEvento: string, detEvento: any, cOrgao: number) {
        // ECONF e cancelamento do ECONF: descEvento é enumeração fixa no XSD e vem antes do resto, por causa da sequência
        if (ehEventoEconf(tpEvento)) {
            const { descEvento: _ignorado, ...resto } = detEvento || {};
            return { descEvento: descEventoEconf(tpEvento), ...resto };
        }
        if (tpEvento !== '110112') return detEvento;

        const { nProt, xJust, chNFeRef, verAplic, cOrgaoAutor } = detEvento || {};
        if (!nProt) throw new Error('110112: informe detEvento.nProt, o protocolo de autorização da NFC-e a cancelar.');
        if (typeof xJust !== 'string' || xJust.trim().length < 15) {
            throw new Error('110112: detEvento.xJust deve ter no mínimo 15 caracteres.');
        }
        if (typeof chNFeRef !== 'string' || !/^[0-9A-Z]{44}$/.test(chNFeRef)) {
            throw new Error('110112: detEvento.chNFeRef deve ser a chave de 44 posições da NFC-e substituta.');
        }
        if (!verAplic) throw new Error('110112: informe detEvento.verAplic, a versão do aplicativo autor do evento.');

        return {
            descEvento: 'Cancelamento por substituicao',
            cOrgaoAutor: cOrgaoAutor ?? cOrgao,
            tpAutor: 1,
            verAplic,
            nProt,
            xJust: xJust.trim(),
            chNFeRef,
        };
    }

    /**
     * Método para gerar o Id do evento
     */
    private getID(evento: TipoEvento) {
        const { tpEvento, chNFe, nSeqEvento } = evento;

        // Validação do tipo do evento (tpEvento)
        if (typeof tpEvento !== 'string' || !/^\d{6}$/.test(tpEvento)) {
            throw new Error('tpEvento deve ser uma string com 6 dígitos.');
        }

        // Validação da chave da NF-e (chNFe)
        if (typeof chNFe !== 'string' || !/^\d{44}$/.test(chNFe)) {
            throw new Error('chNFe deve ser uma string com 44 dígitos.');
        }

        // Validação do número sequencial do evento (nSeqEvento)
        if (!Number.isInteger(nSeqEvento) || nSeqEvento < 1 || nSeqEvento > 99) {
            throw new Error('nSeqEvento deve ser um número entre 1 e 99.');
        }

        // Preenchendo o número sequencial do evento com zeros à esquerda
        const nSeqEventoPadded = nSeqEvento.toString().padStart(2, '0');

        // Construção do ID
        const id = `ID${tpEvento}${chNFe}${nSeqEventoPadded}`;

        // Verificação do comprimento do ID
        if (id.length !== 54) {
            throw new Error('O ID construído não tem 54 caracteres.');
        }

        return id; // Retorna o ID validado
    }

    /**
     * Verifica se o evento será disparado para o ambiente nacional ou para o estado pré-definido
     */
    private isAmbienteNacional(tpEvento: string) {
        // Para NFCe, cancelamento (110111) e cancelamento por substituição (110112) são regionais
        switch (tpEvento) {
            case '110111':
            case '110112':
                return false;
            default:
                return false;
        }
    }

    /**
     * Retorna o nome do Evento
     */
    private getTipoEventoName(tpEvento: string) {
        switch (tpEvento) {
            case '110111':
                return 'Cancelamento';
<<<<<<< HEAD
            case '110112':
                return 'Cancelamento por Substituição';
            case '110750':
            case '110751':
                return nomeDoEventoEconf(tpEvento) as string;
=======
            case '110300':
                return 'Vinculação Pagamento';
            case '110001':
                return 'Cancelamento de Evento';
>>>>>>> a3e0b1caf241aa7ac84ec7224a36e105daf4df3e
            default:
                return 'Desconhecido';
        }
    }

    private separaEventosPorAmbiente(evento: TipoEvento[]) {
        logger.info('Dividindo eventos por ambiente', {
            context: 'NFCERecepcaoEventoService',
        });
        // Para NFCe, todos os eventos são regionais
        const nacional: TipoEvento[] = [];
        const regional = evento;

        return { nacional, regional };
    }

    /**
     * Criação do XML
     */
    private gerarXmlRecepcaoEvento(evento: TipoEvento[], idLote: number, ambienteNacional: boolean) {
        const { nfe: { ambiente } } = this.environment.getConfig();

        for (let i = 0; i < evento.length; i++) {
            const eventoProps = evento[i];

            const {
                cOrgao,
                tpEvento,
                chNFe,
                nSeqEvento,
                CNPJ,
                CPF,
                detEvento,
                dhEvento,
                verEvento
            } = eventoProps;

            const idEvento = this.getID(eventoProps);
            const orgao = ambienteNacional ? 91 : cOrgao;

            this.tpEvento = tpEvento;

            //  XML parte 1
            const eventoObject = {
                $: {
                    versao: "1.00",
                    xmlns: 'http://www.portalfiscal.inf.br/nfe'
                },
                infEvento: {
                    $: {
                        Id: idEvento,
                    },
                    cOrgao: orgao,
                    tpAmb: ambiente,
                    ...(CNPJ ? { CNPJ } : { CPF }),
                    chNFe: chNFe,
                    dhEvento: dhEvento,
                    tpEvento: tpEvento,
                    nSeqEvento: nSeqEvento,
                    verEvento: verEvento,
                    detEvento: {
                        $: {
                            versao: "1.00",
                        },
<<<<<<< HEAD
                        ...this.montarDetEvento(tpEvento, detEvento, cOrgao),
=======
                        ...(tpEvento === '110300' ? formatarDetEventoVinculacaoPagamento(detEvento) : detEvento),
>>>>>>> a3e0b1caf241aa7ac84ec7224a36e105daf4df3e
                    },
                }
            }

            // Gera primeira parte do XML
            const eventoXML = this.xmlBuilder.gerarXml(eventoObject, 'evento', this.metodo)
            const xmlAssinado = this.xmlBuilder.assinarXML(eventoXML, 'infEvento');
            if (ambienteNacional) {
                this.xmlEventosNacionais.push(xmlAssinado);
            } else {
                this.xmlEventosRegionais.push(xmlAssinado);
            }
        }

        // XML parte 2
        const envEvento = {
            $: {
                versao: "1.00",
                xmlns: 'http://www.portalfiscal.inf.br/nfe'
            },
            idLote,
            _: '[XML]'
        }

        // Gera Segunda parte do XML
        const xml = this.xmlBuilder.gerarXml(envEvento, 'envEvento', this.metodo)
        if (ambienteNacional) {
            return xml.replace('[XML]', this.xmlEventosNacionais.join(''));
        }
        return xml.replace('[XML]', this.xmlEventosRegionais.join(''));
    }

    private trataRetorno(responseInJson: GenericObject) {
        logger.info('Tratando retorno dos eventos NFCe', {
            context: 'NFCERecepcaoEventoService',
        });
        const retornoEventos = this.utility.findInObj(responseInJson, 'retEvento')

        if (retornoEventos instanceof Array) {
            for (let i = 0; i < retornoEventos.length; i++) {
                const chNFe = retornoEventos[i].infEvento.chNFe;
                const xMotivo = retornoEventos[i].infEvento.xMotivo;
                const cStat = retornoEventos[i].infEvento.cStat;
                const tipoEvento = this.getTipoEventoName(retornoEventos[i].infEvento.tpEvento);
                this.xMotivoPorEvento.push({
                    chNFe,
                    xMotivo,
                    cStat,
                    tipoEvento
                })
            }
            return this.xMotivoPorEvento;
        }
        const chNFe = retornoEventos.infEvento.chNFe;
        const xMotivo = retornoEventos.infEvento.xMotivo;
        const cStat = retornoEventos.infEvento.cStat;
        const tipoEvento = this.getTipoEventoName(retornoEventos.infEvento.tpEvento);
        this.xMotivoPorEvento.push({
            chNFe,
            xMotivo,
            cStat,
            tipoEvento
        })

        return this.xMotivoPorEvento;
    }

    protected async callWebService(xmlConsulta: string, webServiceUrl: string, ContentType: string, action: string, agent: Agent): Promise<AxiosResponse<any, any>> {
        const startTime = Date.now();

        const headers = {
            'Content-Type': ContentType,
            'SOAPAction': action,
        };

        logger.http('Iniciando comunicação com o webservice NFCe', {
            context: `NFCERecepcaoEventoService`,
            method: this.metodo,
            url: webServiceUrl,
            action,
            headers,
        });

        const response = await this.axios.post(webServiceUrl, xmlConsulta, {
            headers,
            httpsAgent: agent
        });

        const duration = Date.now() - startTime;

        logger.http('Comunicação NFCe concluída com sucesso', {
            context: `NFCERecepcaoEventoService`,
            method: this.metodo,
            duration: `${duration}ms`,
            responseSize: response.data ? JSON.stringify(response.data).length : 0
        });

        return response;
    }

    /**
     * ECONF (110750) e cancelamento (110751): o envEvento genérico não valida o detEvento (xs:any skip), então o lote
     * é validado contra o XSD do evento, na pasta `econf` do pacote shared, antes de ir ao autorizador da UF.
     */
    private async validarLoteEconf(evento: TipoEvento[], xml: string) {
        const schema = schemaDoLoteEconf(evento);
        if (!schema) return;
        try {
            await NFE_SchemaValidate(xml, schema, { environment: this.environment });
        } catch (error: any) {
            throw new Error(`NFCE_RecepcaoEvento: o XML do ${nomeDoEventoEconf(evento[0].tpEvento)} não passa no XSD. ${error?.message ?? error}`);
        }
    }

    protected async enviaEvento(evento: TipoEvento[], idLote: number, tipoAmbiente: number) {
        let xmlConsulta: string = '';
        let xmlConsultaSoap: string = '';
        const ContentType = this.setContentType();
        const ambienteNacional = tipoAmbiente === 0 ? true : false;
        try {
            // Gerando XML para evento NFCe
            xmlConsulta = this.gerarXmlRecepcaoEvento(evento, idLote, ambienteNacional);

            await this.validarLoteEconf(evento, xmlConsulta);

            const { xmlFormated, agent, webServiceUrl, action } = await this.gerarConsulta.gerarConsulta(xmlConsulta, this.metodo, ambienteNacional || this.isAmbienteNacional(this.tpEvento), '', this.modelo);

            xmlConsultaSoap = xmlFormated;

            const xmlRetorno = await this.callWebService(xmlFormated, webServiceUrl, ContentType, action, agent);

            return xmlRetorno.data
        } finally {
            // Salva XML de Consulta
            const fileName = ambienteNacional ? 'RecepcaoEvento[Nacional]-consulta' : 'RecepcaoEvento[Regional]-consulta'
            this.utility.salvaConsulta(xmlConsulta, xmlConsultaSoap, this.metodo, fileName);
        }
    }

    /**
     * Método principal de execução
     */
    async Exec(data: EventoNFe) {
        const { evento, idLote, modelo } = data;
        validarTamanhoDoLote(evento);
        const { nacional, regional } = this.separaEventosPorAmbiente(evento);

        if (modelo === '65') this.modelo = 'NFCe';

        // Enviar eventos ambiente nacional e regional separadamente
        let responseNacionalInJson, responseRegionalInJson = null
        let finalResponseInJson = []

        if (nacional.length > 0) {
            
            const retornoNacional = await this.enviaEvento(nacional, idLote, 0);

            responseNacionalInJson = this.utility.verificaRejeicao(retornoNacional, this.metodo);

            this.utility.salvaRetorno(retornoNacional, responseNacionalInJson, this.metodo, 'RecepcaoEvento[Nacional]-retorno');

            this.trataRetorno(responseNacionalInJson);
            finalResponseInJson.push(responseNacionalInJson)
        }

        if (regional.length > 0) {
            const retornoRegional = await this.enviaEvento(regional, idLote, 1);

            responseRegionalInJson = this.utility.verificaRejeicao(retornoRegional, this.metodo);

            this.utility.salvaRetorno(retornoRegional, responseRegionalInJson, this.metodo, 'RecepcaoEvento[Regional]-retorno');

            this.trataRetorno(responseRegionalInJson);
            finalResponseInJson.push(responseRegionalInJson)
        }

        return {
            success: true,
            xMotivos: this.xMotivoPorEvento,
            response: finalResponseInJson,
        };
    }
}

export default NFCERecepcaoEventoService;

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

import { NFeWizardProps } from '@nfewizard/types/shared';
import { Cancelamento, CancelamentoPorSubstituicao, ConciliacaoFinanceira, CancelamentoConciliacaoFinanceira, CancelamentoEvento, VinculacaoPagamento } from '@nfewizard/types/nfe';
import { Environment, Utility, XmlBuilder, GerarConsulta, SaveFiles, logger } from '@nfewizard/shared';
import { AxiosInstance } from 'axios';
import { NFCEAutorizacaoService } from './services/NFCEAutorizacao/NFCEAutorizacaoService.js';
import { NFCECancelamentoService } from './services/NFCERecepcaoEvento/NFCECancelamentoService.js';
import { NFCEAutorizacao } from './operations/NFCEAutorizacao/NFCEAutorizacao.js';
import { NFCECancelamento } from './operations/NFCERecepcaoEvento/NFCECancelamento.js';
import { NFCEStatusServicoService } from './services/NFCEStatusServico/NFCEStatusServicoService.js';
import { NFCEStatusServico } from './operations/NFCEStatusServico/NFCEStatusServico.js';
import { NFCEVinculacaoPagamentoService } from './services/NFCERecepcaoEvento/NFCEVinculacaoPagamentoService.js';
import { NFCEVinculacaoPagamento } from './operations/NFCERecepcaoEvento/NFCEVinculacaoPagamento.js';
import { NFCECancelamentoEventoService } from './services/NFCERecepcaoEvento/NFCECancelamentoEventoService.js';
import { NFCECancelamentoEvento } from './operations/NFCERecepcaoEvento/NFCECancelamentoEvento.js';

/**
 * Tira a chave de acesso das linhas impressas no console: a chave identifica a venda
 * (e leva o CNPJ do emitente) e não deve ir parar em log de terminal. O retorno da
 * função pública segue completo; só a tabela de acompanhamento perde a coluna.
 */
function semChaveDeAcesso(linhas: any): any {
    if (!Array.isArray(linhas)) return linhas;
    return linhas.map((linha) => {
        if (!linha || typeof linha !== 'object') return linha;
        const { chNFe, chave, chaveAcesso, ...resto } = linha;
        return resto;
    });
}

/**
 * Classe principal para operações NFCe
 * Fornece interface simplificada para autorização e consulta de NFCe
 * Segue o mesmo padrão de NFeWizard do pacote principal
 */
export class NFCEWizard {
    private config: NFeWizardProps = {} as NFeWizardProps;
    private environment: Environment = {} as Environment;
    private utility: Utility = {} as Utility;
    private xmlBuilder: XmlBuilder = {} as XmlBuilder;
    private axios: AxiosInstance = {} as AxiosInstance;
    private saveFiles: SaveFiles = {} as SaveFiles;
    private gerarConsulta: GerarConsulta = {} as GerarConsulta;

    constructor() {
        // Construtor vazio - environment será carregado via NFE_LoadEnvironment
    }

    /**
     * Carrega as configurações do ambiente NFCe
     * @param config - Configurações do NFeWizard (mesmo formato do pacote principal)
     */
    async NFE_LoadEnvironment({ config }: { config: NFeWizardProps }) {
        try {
            this.config = config;
            // Carrega Ambiente (mesmo padrão do NFeWizard)
            this.environment = new Environment(this.config);
            const { axios } = await this.environment.loadEnvironment();
            this.axios = axios;

            // Inicia método de Utilitários
            this.utility = new Utility(this.environment);
            this.saveFiles = new SaveFiles(this.environment, this.utility);

            // Inicia método de geração de XML
            this.xmlBuilder = new XmlBuilder(this.environment);
            this.gerarConsulta = new GerarConsulta(this.environment, this.utility, this.xmlBuilder);

        } catch (error) {
            logger.error(``, error, { context: 'NFE_LoadEnvironment' });
            throw new Error(`Erro ao inicializar a lib: ${error}`);
        }
    }

    /**
     * Autoriza uma NFCe
     * @param nfce - Dados da NFCe em JSON do padrão da lib (`NFe`) ou um XML
     *               de envio (`enviNFe` / `NFe` solo) em string. Quando string,
     *               o XML é convertido para JSON antes de seguir o fluxo normal.
     * @returns Resultado da autorização
     */
    async NFCE_Autorizacao(nfce?: any): Promise<any> {
        try {
            const nfceAutorizacaoService = new NFCEAutorizacaoService(
                this.environment, 
                this.utility, 
                this.xmlBuilder, 
                this.axios, 
                this.saveFiles, 
                this.gerarConsulta
            );
            const nfceAutorizacao = new NFCEAutorizacao(nfceAutorizacaoService);
            const response = await nfceAutorizacao.Exec(nfce);

            console.log('Retorno NFCE_Autorizacao');
            console.table(semChaveDeAcesso(response.xMotivo));
            console.log('===================================');

            return response.xmls
        } catch (error: any) {
            logger.error(``, error, { context: 'NFCE_Autorizacao' });
            throw new Error(`NFCE_Autorizacao: ${error.message}`)
        }
    }

    /**
     * Retransmite uma NFCe emitida em contingência para obtenção de autorização.
     * Regras: tpEmis permitido apenas 4 (EPEC) ou 9 (Off-line).
     */
    async NFCE_TransmitirContingencia(nfce?: any): Promise<any> {
        try {
            const nfceAutorizacaoService = new NFCEAutorizacaoService(
                this.environment,
                this.utility,
                this.xmlBuilder,
                this.axios,
                this.saveFiles,
                this.gerarConsulta
            );
            const nfceAutorizacao = new NFCEAutorizacao(nfceAutorizacaoService);
            const response = await nfceAutorizacao.ExecTransmitirContingencia(nfce);

            console.log('Retorno NFCE_TransmitirContingencia');
            console.table(semChaveDeAcesso(response.xMotivo));
            console.log('===================================');

            return response.xmls;
        } catch (error: any) {
            logger.error(``, error, { context: 'NFCE_TransmitirContingencia' });
            throw new Error(`NFCE_TransmitirContingencia: ${error.message}`)
        }
    }

    /**
     * Consulta o retorno da autorização de uma NFCe
     * @param recibo - Número do recibo da autorização
     * @returns Resultado da consulta
     */
    // async NFCE_RetornoAutorizacao(recibo?: string): Promise<any> {
    //     try {
    //         const nfceRetornoAutorizacaoService = new NFCERetornoAutorizacaoService(
    //             this.environment, 
    //             this.utility, 
    //             this.xmlBuilder, 
    //             this.axios, 
    //             this.saveFiles, 
    //             this.gerarConsulta
    //         );
    //         const nfceRetornoAutorizacao = new NFCERetornoAutorizacao(nfceRetornoAutorizacaoService);
    //         return await nfceRetornoAutorizacao.Exec(recibo);
    //     } catch (error) {
    //         logger.error(``, error, { context: 'NFCE_RetornoAutorizacao' });
    //         throw error;
    //     }
    // }

    /**
     * Cancelamento de NFCe
     * @param evento - Dados do evento de cancelamento
     * @returns Resultado do cancelamento
     */
    async NFCE_Cancelamento(evento: Cancelamento): Promise<any> {
        try {
            // Adiciona automaticamente o modelo 65 para NFCe
            const eventoComModelo = {
                ...evento,
                modelo: '65'
            };

            const nfceCancelamentoService = new NFCECancelamentoService(
                this.environment, 
                this.utility, 
                this.xmlBuilder, 
                this.axios, 
                this.saveFiles, 
                this.gerarConsulta
            );
            const nfceCancelamento = new NFCECancelamento(nfceCancelamentoService);
            const response = await nfceCancelamento.Exec(eventoComModelo);

            console.log('Retorno NFCE_Cancelamento');
            console.table(semChaveDeAcesso(response.xMotivos));
            console.log('===================================');

            return response;
        } catch (error: any) {
            logger.error(``, error, { context: 'NFCE_Cancelamento' });
            throw new Error(`NFCE_Cancelamento: ${error.message}`);
        }
    }

    /**
     * Cancelamento por substituição (evento 110112): cancela a NFC-e emitida em contingência
     * off-line (tpEmis 9) depois que a substituta, com a chave em `chNFeRef`, foi autorizada.
     * A lib preenche `tpEvento`, `descEvento` e `tpAutor`.
     */
    async NFCE_CancelamentoPorSubstituicao(evento: CancelamentoPorSubstituicao): Promise<any> {
        try {
            const eventoComModelo: any = {
                idLote: evento.idLote,
                modelo: '65',
                evento: evento.evento.map((e) => ({ ...e, tpEvento: '110112' })),
            };

            const nfceCancelamentoService = new NFCECancelamentoService(
                this.environment,
                this.utility,
                this.xmlBuilder,
                this.axios,
                this.saveFiles,
                this.gerarConsulta
            );
            const nfceCancelamento = new NFCECancelamento(nfceCancelamentoService);
            const response = await nfceCancelamento.Exec(eventoComModelo);

            console.log('Retorno NFCE_CancelamentoPorSubstituicao');
            console.table(semChaveDeAcesso(response.xMotivos));
            console.log('===================================');

            return response;
        } catch (error: any) {
            logger.error(``, error, { context: 'NFCE_CancelamentoPorSubstituicao' });
            throw new Error(`NFCE_CancelamentoPorSubstituicao: ${error.message}`);
        }
    }

    /** Envia um lote de eventos da NFC-e pelo serviço de recepção de evento da UF. */
    private async enviarEventoNfce(nome: string, tpEvento: '110750' | '110751', lote: { idLote: number; evento: any[] }): Promise<any> {
        try {
            const eventoComModelo: any = {
                idLote: lote.idLote,
                modelo: '65',
                evento: lote.evento.map((e) => ({ ...e, tpEvento })),
            };

            const servico = new NFCECancelamentoService(
                this.environment,
                this.utility,
                this.xmlBuilder,
                this.axios,
                this.saveFiles,
                this.gerarConsulta
            );
            const response = await new NFCECancelamento(servico).Exec(eventoComModelo);

            console.log(`Retorno ${nome}`);
            console.table(semChaveDeAcesso(response.xMotivos));
            console.log('===================================');

            return response;
        } catch (error: any) {
            logger.error(``, error, { context: nome });
            throw new Error(`${nome}: ${error.message}`);
        }
    }

    /**
     * Conciliação financeira (ECONF, evento 110750), NT 2024.002: informa à SEFAZ como a NFC-e foi paga.
     * Vai ao autorizador da UF. A lib preenche `tpEvento` e `descEvento` e valida o lote contra o XSD do ECONF.
     */
    async NFCE_ConciliacaoFinanceira(evento: ConciliacaoFinanceira): Promise<any> {
        return this.enviarEventoNfce('NFCE_ConciliacaoFinanceira', '110750', evento);
    }

    /** Cancelamento da conciliação financeira (evento 110751) da NFC-e. */
    async NFCE_CancelamentoConciliacaoFinanceira(evento: CancelamentoConciliacaoFinanceira): Promise<any> {
        return this.enviarEventoNfce('NFCE_CancelamentoConciliacaoFinanceira', '110751', evento);
    }

    /**
     * Status do serviço da SEFAZ para a NFC-e (modelo 65), no webservice próprio da NFC-e da UF.
     * @returns Retorno da consulta (cStat, xMotivo, ...)
     */
    async NFCE_ConsultaStatusServico(): Promise<any> {
        try {
            const nfceStatusServicoService = new NFCEStatusServicoService(
                this.environment,
                this.utility,
                this.xmlBuilder,
                this.axios,
                this.saveFiles,
                this.gerarConsulta
            );
            const nfceStatusServico = new NFCEStatusServico(nfceStatusServicoService as any);
            const response = await nfceStatusServico.Exec();

            console.log('Retorno NFCE_ConsultaStatusServico');
            console.table([{ cStat: response.cStat, xMotivo: response.xMotivo }]);
            console.log('===================================');

            return response;
        } catch (error: any) {
            logger.error(``, error, { context: 'NFCE_ConsultaStatusServico' });
            throw new Error(`NFCE_ConsultaStatusServico: ${error.message}`);
        }
    }

    /**
     * Obtém a instância do Environment (para acesso avançado)
     */
    getEnvironment(): Environment {
        return this.environment;
    }

    /**
     * Vinculação Pagamento (110300, NT 2026.006): vincula uma transação de pagamento
     * (split payment) a uma NFCe autorizada
     * @param evento - Dados do evento de vinculação
     * @returns Resultado do evento
     */
    async NFCE_VinculacaoPagamento(evento: VinculacaoPagamento): Promise<any> {
        try {
            const eventoComModelo = {
                ...evento,
                modelo: '65'
            };

            const nfceVinculacaoPagamentoService = new NFCEVinculacaoPagamentoService(
                this.environment,
                this.utility,
                this.xmlBuilder,
                this.axios,
                this.saveFiles,
                this.gerarConsulta
            );
            const nfceVinculacaoPagamento = new NFCEVinculacaoPagamento(nfceVinculacaoPagamentoService);
            const response = await nfceVinculacaoPagamento.Exec(eventoComModelo);

            console.log('Retorno NFCE_VinculacaoPagamento');
            console.table(semChaveDeAcesso(response.xMotivos));
            console.log('===================================');

            return response;
        } catch (error: any) {
            logger.error(``, error, { context: 'NFCE_VinculacaoPagamento' });
            throw new Error(`NFCE_VinculacaoPagamento: ${error.message}`);
        }
    }

    /**
     * Cancelamento de Evento (110001, NT 2025.002): cancela um evento autorizado,
     * como a Vinculação Pagamento
     * @param evento - Dados do evento de cancelamento
     * @returns Resultado do evento
     */
    async NFCE_CancelamentoEvento(evento: CancelamentoEvento): Promise<any> {
        try {
            const eventoComModelo = {
                ...evento,
                modelo: '65'
            };

            const nfceCancelamentoEventoService = new NFCECancelamentoEventoService(
                this.environment,
                this.utility,
                this.xmlBuilder,
                this.axios,
                this.saveFiles,
                this.gerarConsulta
            );
            const nfceCancelamentoEvento = new NFCECancelamentoEvento(nfceCancelamentoEventoService);
            const response = await nfceCancelamentoEvento.Exec(eventoComModelo);

            console.log('Retorno NFCE_CancelamentoEvento');
            console.table(semChaveDeAcesso(response.xMotivos));
            console.log('===================================');

            return response;
        } catch (error: any) {
            logger.error(``, error, { context: 'NFCE_CancelamentoEvento' });
            throw new Error(`NFCE_CancelamentoEvento: ${error.message}`);
        }
    }

    /**
     * Obtém a instância do Environment (para acesso avançado)
     */
    getEnvironment(): Environment {
        return this.environment;
    }
}

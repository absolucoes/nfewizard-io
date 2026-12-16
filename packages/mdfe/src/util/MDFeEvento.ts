import { Builder } from 'xml2js';

/**
 * 110111 cancelamento, 110112 encerramento, 110114 inclusão de condutor e, desde o -vanir.19, os eventos da ANTT:
 * 110115 inclusão de DF-e, 110116 pagamento da operação de transporte e 110118 alteração do pagamento do serviço
 * (MOC 3.00b e NT 2025.001). A montagem segue os XSDs do pacote; a do upstream (`@nfewizard/mdfe`) serviu de conferência.
 */
export type TipoEventoMdfe = '110111' | '110112' | '110114' | '110115' | '110116' | '110118';

/** Um documento incluído no MDF-e em trânsito (110115): só NF-e, com o município onde descarrega. */
export interface DocumentoIncluidoMdfe {
  cMunDescarga: string;
  xMunDescarga: string;
  chNFe: string;
}

/** Grupo infPag dos eventos de pagamento (110116 e 110118), na ordem do XSD. Informe um entre CPF, CNPJ e idEstrangeiro. */
export interface PagamentoEventoMdfe {
  xNome?: string;
  CPF?: string;
  CNPJ?: string;
  idEstrangeiro?: string;
  Comp: { tpComp: '01' | '02' | '03' | '04' | '99'; vComp: string; xComp?: string }[];
  vContrato: string;
  indPag: '0' | '1';
  vAdiant?: string;
  indAntecipaAdiant?: '1';
  infPrazo?: { nParcela: string; dVenc: string; vParcela: string }[];
  tpAntecip?: '0' | '1' | '2';
  infBanc: { codBanco?: string; codAgencia?: string; CNPJIPEF?: string; PIX?: string };
}

export interface DadosEventoMdfe {
  tpEvento: TipoEventoMdfe;
  cOrgao: string;
  tpAmb: 1 | 2;
  cnpj: string;
  chave: string;
  dhEvento: string;
  nSeqEvento?: number;
  nProt?: string;
  xJust?: string;
  dtEnc?: string;
  cUF?: string;
  cMun?: string;
  xNome?: string;
  cpf?: string;
  /** 110115: município de carregamento e os documentos incluídos. */
  cMunCarrega?: string;
  xMunCarrega?: string;
  infDoc?: DocumentoIncluidoMdfe[];
  /** 110116: viagens cobertas pelo pagamento (qtdViagens e nroViagem, 5 dígitos cada). */
  infViagens?: { qtdViagens: string; nroViagem: string };
  /** 110116 e 110118: o pagamento. */
  infPag?: PagamentoEventoMdfe[];
}

const EVENTOS: Record<TipoEventoMdfe, { elemento: string; descricao: string }> = {
  '110111': { elemento: 'evCancMDFe', descricao: 'Cancelamento' },
  '110112': { elemento: 'evEncMDFe', descricao: 'Encerramento' },
  '110114': { elemento: 'evIncCondutorMDFe', descricao: 'Inclusao Condutor' },
  '110115': { elemento: 'evIncDFeMDFe', descricao: 'Inclusao DF-e' },
  '110116': { elemento: 'evPagtoOperMDFe', descricao: 'Pagamento Operacao MDF-e' },
  '110118': { elemento: 'evAlteracaoPagtoServMDFe', descricao: 'Alteracao Pagamento Servico MDFe' }
};

/** infPag na ordem do XSD (xml2js escreve as chaves na ordem do objeto). */
function ordenarPagamento(p: PagamentoEventoMdfe): Record<string, unknown> {
  const documentos = [p.CPF, p.CNPJ, p.idEstrangeiro].filter((d) => d !== undefined && d !== '');
  if (documentos.length !== 1) throw new Error('MDFE_EVENTO_PAGAMENTO_DOCUMENTO');
  if (!p.Comp?.length) throw new Error('MDFE_EVENTO_PAGAMENTO_SEM_COMPONENTE');
  const o: Record<string, unknown> = {};
  if (p.xNome) o.xNome = p.xNome;
  if (p.CPF) o.CPF = p.CPF;
  if (p.CNPJ) o.CNPJ = p.CNPJ;
  if (p.idEstrangeiro !== undefined && p.idEstrangeiro !== '') o.idEstrangeiro = p.idEstrangeiro;
  o.Comp = p.Comp.map((c) => ({ tpComp: c.tpComp, vComp: c.vComp, ...(c.xComp ? { xComp: c.xComp } : {}) }));
  o.vContrato = p.vContrato;
  o.indPag = p.indPag;
  if (p.vAdiant) o.vAdiant = p.vAdiant;
  if (p.indAntecipaAdiant) o.indAntecipaAdiant = p.indAntecipaAdiant;
  if (p.infPrazo?.length) o.infPrazo = p.infPrazo.map((x) => ({ nParcela: x.nParcela, dVenc: x.dVenc, vParcela: x.vParcela }));
  if (p.tpAntecip) o.tpAntecip = p.tpAntecip;
  const b = p.infBanc ?? {};
  if (b.PIX) o.infBanc = { PIX: b.PIX };
  else if (b.CNPJIPEF) o.infBanc = { CNPJIPEF: b.CNPJIPEF };
  else if (b.codBanco && b.codAgencia) o.infBanc = { codBanco: b.codBanco, codAgencia: b.codAgencia };
  else throw new Error('MDFE_EVENTO_PAGAMENTO_SEM_BANCO');
  return o;
}

export function montarXmlEventoMdfe(dados: DadosEventoMdfe): string {
  if (!/^[0-9A-Z]{44}$/.test(dados.chave)) throw new Error('MDFE_CHAVE_INVALIDA');
  if (!/^[0-9A-Z]{14}$/.test(dados.cnpj)) throw new Error('MDFE_CNPJ_INVALIDO');
  const tipo = EVENTOS[dados.tpEvento];
  if (!tipo) throw new Error('MDFE_EVENTO_TIPO_INVALIDO');
  const nSeqEvento = String(dados.nSeqEvento ?? 1).padStart(2, '0');
  const detalhe: Record<string, unknown> = { descEvento: tipo.descricao };
  if (dados.tpEvento === '110111') Object.assign(detalhe, { nProt: dados.nProt, xJust: dados.xJust });
  if (dados.tpEvento === '110112') Object.assign(detalhe, { nProt: dados.nProt, dtEnc: dados.dtEnc, cUF: dados.cUF, cMun: dados.cMun });
  if (dados.tpEvento === '110114') Object.assign(detalhe, { condutor: { xNome: dados.xNome, CPF: dados.cpf } });
  if (dados.tpEvento === '110115') {
    if (!dados.infDoc?.length) throw new Error('MDFE_EVENTO_INCLUSAO_SEM_DOCUMENTO');
    Object.assign(detalhe, {
      nProt: dados.nProt,
      cMunCarrega: dados.cMunCarrega,
      xMunCarrega: dados.xMunCarrega,
      infDoc: dados.infDoc.map((d) => ({ cMunDescarga: d.cMunDescarga, xMunDescarga: d.xMunDescarga, chNFe: d.chNFe }))
    });
  }
  if (dados.tpEvento === '110116') {
    if (!dados.infViagens || !dados.infPag?.length) throw new Error('MDFE_EVENTO_PAGAMENTO_INCOMPLETO');
    Object.assign(detalhe, {
      nProt: dados.nProt,
      infViagens: { qtdViagens: dados.infViagens.qtdViagens, nroViagem: dados.infViagens.nroViagem },
      infPag: dados.infPag.map(ordenarPagamento)
    });
  }
  if (dados.tpEvento === '110118') {
    if (!dados.infPag?.length) throw new Error('MDFE_EVENTO_PAGAMENTO_INCOMPLETO');
    Object.assign(detalhe, { nProt: dados.nProt, infPag: dados.infPag.map(ordenarPagamento) });
  }

  const evento = {
    $: { xmlns: 'http://www.portalfiscal.inf.br/mdfe', versao: '3.00' },
    infEvento: {
      $: { Id: 'ID' + dados.tpEvento + dados.chave + nSeqEvento },
      cOrgao: dados.cOrgao,
      tpAmb: dados.tpAmb,
      CNPJ: dados.cnpj,
      chMDFe: dados.chave,
      dhEvento: dados.dhEvento,
      tpEvento: dados.tpEvento,
      nSeqEvento,
      detEvento: { $: { versaoEvento: '3.00' }, [tipo.elemento]: detalhe }
    }
  };
  return new Builder({ headless: true, renderOpts: { pretty: false } }).buildObject({ eventoMDFe: evento });
}

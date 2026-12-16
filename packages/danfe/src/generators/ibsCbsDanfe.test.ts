import fs from 'fs';
import os from 'os';
import path from 'path';
import { NFE_GerarDanfe } from './index.js';
import { textoDoPdf as extrair } from '../../test-support/pdfTexto';

// Correção do Vanir: DANFE no leiaute da NT 2026.010 (IBS, CBS e IS). Todos os dados abaixo são fictícios.

const CHAVE = '52261211222333000181550010000000021123456780';

const ICMS_00 = '<ICMS><ICMS00><orig>0</orig><CST>00</CST><modBC>3</modBC><vBC>100.00</vBC><pICMS>12.00</pICMS><vICMS>12.00</vICMS></ICMS00></ICMS>';
const IBSCBS_ITEM =
    '<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><vBC>88.00</vBC>' +
    '<gIBSUF><pIBSUF>0.1000</pIBSUF><vIBSUF>0.09</vIBSUF></gIBSUF>' +
    '<gIBSMun><pIBSMun>0.0000</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>0.09</vIBS>' +
    '<gCBS><pCBS>0.9000</pCBS><vCBS>0.79</vCBS></gCBS></gIBSCBS></IBSCBS>';
const IBSCBS_COM_REDUCAO =
    '<IBSCBS><CST>200</CST><cClassTrib>200003</cClassTrib><gIBSCBS><vBC>88.00</vBC>' +
    '<gIBSUF><pIBSUF>0.1000</pIBSUF><gRed><pRedAliq>60.0000</pRedAliq><pAliqEfet>0.0400</pAliqEfet></gRed><vIBSUF>0.04</vIBSUF></gIBSUF>' +
    '<gIBSMun><pIBSMun>0.0000</pIBSMun><gRed><pRedAliq>60.0000</pRedAliq><pAliqEfet>0.0000</pAliqEfet></gRed><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>0.04</vIBS>' +
    '<gCBS><pCBS>0.9000</pCBS><gRed><pRedAliq>60.0000</pRedAliq><pAliqEfet>0.3600</pAliqEfet></gRed><vCBS>0.32</vCBS></gCBS></gIBSCBS></IBSCBS>';
const IBSCBS_TOT =
    '<IBSCBSTot><vBCIBSCBS>88.00</vBCIBSCBS><gIBS><gIBSUF><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSUF>0.09</vIBSUF></gIBSUF>' +
    '<gIBSMun><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>0.09</vIBS><vCredPres>0.00</vCredPres><vCredPresCondSus>0.00</vCredPresCondSus></gIBS>' +
    '<gCBS><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vCBS>0.79</vCBS><vCredPres>0.00</vCredPres><vCredPresCondSus>0.00</vCredPresCondSus></gCBS></IBSCBSTot>';

const nfeProc = (impostoDoItem: string, totaisReforma: string, crt = '3') =>
    '<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe xmlns="http://www.portalfiscal.inf.br/nfe">' +
    `<infNFe Id="NFe${CHAVE}" versao="4.00">` +
    '<ide><cUF>52</cUF><cNF>12345678</cNF><natOp>Venda de mercadoria</natOp><mod>55</mod><serie>1</serie><nNF>2</nNF><dhEmi>2026-12-08T10:00:00-03:00</dhEmi><tpNF>1</tpNF><idDest>1</idDest><cMunFG>5208707</cMunFG><tpImp>1</tpImp><tpEmis>1</tpEmis><cDV>0</cDV><tpAmb>2</tpAmb><finNFe>1</finNFe><indFinal>1</indFinal><indPres>1</indPres><procEmi>0</procEmi><verProc>teste</verProc></ide>' +
    `<emit><CNPJ>11222333000181</CNPJ><xNome>Empresa Ficticia de Teste Ltda</xNome><xFant>Fantasia Teste</xFant><enderEmit><xLgr>Rua de Teste</xLgr><nro>10</nro><xBairro>Centro</xBairro><cMun>5208707</cMun><xMun>Goiania</xMun><UF>GO</UF><CEP>74000000</CEP><cPais>1058</cPais><xPais>Brasil</xPais><fone>6233334444</fone></enderEmit><IE>123456789</IE><CRT>${crt}</CRT></emit>` +
    '<dest><CNPJ>99888777000166</CNPJ><xNome>Cliente Ficticio Ltda</xNome><enderDest><xLgr>Rua do Cliente</xLgr><nro>20</nro><xBairro>Bairro</xBairro><cMun>5208707</cMun><xMun>Goiania</xMun><UF>GO</UF><CEP>74000111</CEP><cPais>1058</cPais><xPais>Brasil</xPais></enderDest><indIEDest>9</indIEDest></dest>' +
    `<det nItem="1"><prod><cProd>P1</cProd><cEAN>SEM GTIN</cEAN><xProd>Produto de teste</xProd><NCM>23099090</NCM><CFOP>5102</CFOP><uCom>UN</uCom><qCom>1.0000</qCom><vUnCom>100.0000</vUnCom><vProd>100.00</vProd><cEANTrib>SEM GTIN</cEANTrib><uTrib>UN</uTrib><qTrib>1.0000</qTrib><vUnTrib>100.0000</vUnTrib><indTot>1</indTot></prod><imposto>${ICMS_00}${impostoDoItem}</imposto></det>` +
    '<total><ICMSTot><vBC>100.00</vBC><vICMS>12.00</vICMS><vICMSDeson>0.00</vICMSDeson><vFCP>0.00</vFCP><vBCST>0.00</vBCST><vST>0.00</vST><vFCPST>0.00</vFCPST><vFCPSTRet>0.00</vFCPSTRet><vProd>100.00</vProd><vFrete>0.00</vFrete><vSeg>0.00</vSeg><vDesc>0.00</vDesc><vII>0.00</vII><vIPI>0.00</vIPI><vIPIDevol>0.00</vIPIDevol><vPIS>0.00</vPIS><vCOFINS>0.00</vCOFINS><vOutro>0.00</vOutro><vNF>100.00</vNF></ICMSTot>' +
    `${totaisReforma}</total>` +
    '<transp><modFrete>9</modFrete></transp><pag><detPag><tPag>01</tPag><vPag>100.00</vPag></detPag></pag>' +
    '<infAdic><infCpl>Informacao complementar de teste</infCpl></infAdic></infNFe></NFe>' +
    `<protNFe versao="4.00"><infProt><tpAmb>2</tpAmb><verAplic>teste</verAplic><chNFe>${CHAVE}</chNFe><dhRecbto>2026-12-08T10:01:00-03:00</dhRecbto><nProt>152260000000002</nProt><digVal>AA==</digVal><cStat>100</cStat><xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe></nfeProc>`;

jest.setTimeout(30000);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'danfe-ibscbs-'));
async function lerPdf(arquivo: string): Promise<Buffer> {
    for (let i = 0; i < 100; i++) {
        if (fs.existsSync(arquivo)) {
            const buf = fs.readFileSync(arquivo);
            if (buf.subarray(-20).toString('latin1').includes('%%EOF')) return buf;
        }
        await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error('PDF não foi gravado: ' + arquivo);
}
const gerar = async (nome: string, xml: string) => {
    const arquivo = path.join(dir, nome);
    await NFE_GerarDanfe({ data: xml, outputPath: arquivo });
    return extrair(await lerPdf(arquivo)).text.replace(/\s+/g, ' ');
};

describe('DANFE no leiaute da NT 2026.010 (IBS, CBS e IS)', () => {
    it('imprime o quadro TOTAL DO IBS / CBS / IS com os totais do XML', async () => {
        const texto = await gerar('quadro.pdf', nfeProc(IBSCBS_ITEM, IBSCBS_TOT));
        expect(texto).toContain('TOTAL DO IBS / CBS / IS');
        expect(texto).toContain('VALOR DA CBS');
        expect(texto).toContain('VALOR DO IBS UF');
        expect(texto).toContain('VALOR DO IBS MUNICÍPIO');
        expect(texto).toContain('VALOR DO IMPOSTO SELETIVO');
        expect(texto).toContain('0,79');
        expect(texto).not.toContain('MONOFÁSIC');
    });

    it('imprime o CRT do emitente', async () => {
        expect(await gerar('crt3.pdf', nfeProc(IBSCBS_ITEM, IBSCBS_TOT))).toContain('CÓDIGO DO REGIME TRIBUTÁRIO 3 - REGIME NORMAL');
        expect(await gerar('crt1.pdf', nfeProc(IBSCBS_ITEM, IBSCBS_TOT, '1'))).toContain('CÓDIGO DO REGIME TRIBUTÁRIO 1 - SIMPLES NACIONAL');
    });

    it('imprime cClassTrib, base, alíquotas e valores de IBS UF, IBS município e CBS do item', async () => {
        const texto = await gerar('item.pdf', nfeProc(IBSCBS_ITEM, IBSCBS_TOT));
        expect(texto).toContain('cClassTrib 000001');
        // correção do Vanir: o código do produto continua no DANFE no leiaute RTC
        expect(texto).toContain("Cód. P1");
        // leiaute do upstream (NT 2026.010): colunas de base, alíquota e valor de cada tributo
        expect(texto).toContain('IBS/CBS 88,00');
        expect(texto).toContain('IBS UF 0,10% IBS MUN 0,00% CBS 0,90%');
        expect(texto).toContain('IBS UF 0,09 IBS MUN 0,00 CBS 0,79');
    });

    it('com redução (gRed), imprime a alíquota efetiva', async () => {
        const texto = await gerar('reducao.pdf', nfeProc(IBSCBS_COM_REDUCAO, IBSCBS_TOT));
        expect(texto).toContain('IBS UF 0,04% IBS MUN 0,00% CBS 0,36%');
        expect(texto).toContain('IBS UF 0,04 IBS MUN 0,00 CBS 0,32');
        expect(texto).not.toContain('CBS 0,90%');
    });

    it('item sem grupo de alíquota (gIBSCBS) imprime o cClassTrib', async () => {
        const semGrupo = '<IBSCBS><CST>410</CST><cClassTrib>410999</cClassTrib></IBSCBS>';
        const texto = await gerar('sem-grupo.pdf', nfeProc(semGrupo, IBSCBS_TOT));
        expect(texto).toContain('cClassTrib 410999');
    });

    it('imprime a monofasia só quando o total traz gMono', async () => {
        const comMono = IBSCBS_TOT.replace('</IBSCBSTot>', '<gMono><vIBSMono>1.00</vIBSMono><vCBSMono>2.00</vCBSMono><vIBSMonoReten>0.00</vIBSMonoReten><vCBSMonoReten>0.00</vCBSMonoReten><vIBSMonoRet>0.00</vIBSMonoRet><vCBSMonoRet>0.00</vCBSMonoRet></gMono></IBSCBSTot>');
        const texto = await gerar('mono.pdf', nfeProc(IBSCBS_ITEM, comMono));
        expect(texto).toContain('VALOR DO IBS MONOFÁSICO');
        expect(texto).toContain('VALOR DA CBS MONOFÁSICA POR RETENÇÃO');
    });

    it('nota anterior à Reforma (sem IBSCBSTot nem IBSCBS) sai sem o quadro e sem a linha do item', async () => {
        const texto = await gerar('antiga.pdf', nfeProc('', ''));
        expect(texto).not.toContain('TOTAL DO IBS / CBS / IS');
        expect(texto).not.toContain('cClassTrib');
        expect(texto).toContain('CÁLCULO DO IMPOSTO');
    });
});

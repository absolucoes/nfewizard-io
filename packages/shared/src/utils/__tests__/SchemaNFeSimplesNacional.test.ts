import path from 'node:path';
import fs from 'node:fs';
import libxmljs from 'libxmljs2';

// Correção do Vanir: os campos do Simples Nacional da NT 2026.005 (tpRegimeIBSCBS, cAtivSN e os dois
// gTribSN), copiados do PL_010h oficial. Sem eles, o XSD empacotado recusa a NF-e do Simples com IBS/CBS de 2027.
const dirSchemas = path.resolve(__dirname, '../../../resources/schemas');

const envoltorio = (tipo: string, conteudo: string) => {
    const xsd = `<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:n="http://www.portalfiscal.inf.br/nfe" targetNamespace="http://www.portalfiscal.inf.br/nfe" elementFormDefault="qualified"><xs:include schemaLocation="leiauteNFe_v4.00.xsd"/><xs:element name="v" type="n:${tipo}"/></xs:schema>`;
    const xsdDoc = libxmljs.parseXml(xsd, { baseUrl: `${dirSchemas}/` });
    const xmlDoc = libxmljs.parseXml(`<v xmlns="http://www.portalfiscal.inf.br/nfe">${conteudo}</v>`);
    return xmlDoc.validate(xsdDoc);
};

const gIBSCBS =
    '<gIBSCBS><vBC>100.00</vBC><gIBSUF><pIBSUF>0.1000</pIBSUF><vIBSUF>0.10</vIBSUF></gIBSUF>' +
    '<gIBSMun><pIBSMun>0.0000</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>0.10</vIBS>' +
    '<gCBS><pCBS>0.9000</pCBS><vCBS>0.90</vCBS></gCBS></gIBSCBS>';
const gIBSSN = '<gIBSSN><pIBSSN>1.2345</pIBSSN><vIBSSN>1.23</vIBSSN></gIBSSN>';
const gCBSSN = '<gCBSSN><pCBSSN>2.50</pCBSSN><vCBSSN>2.50</vCBSSN></gCBSSN>';
const totalSemSN =
    '<vBCIBSCBS>0.00</vBCIBSCBS><gIBS><gIBSUF><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSUF>0.00</vIBSUF></gIBSUF>' +
    '<gIBSMun><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>0.00</vIBS>' +
    '<vCredPres>0.00</vCredPres><vCredPresCondSus>0.00</vCredPresCondSus></gIBS>' +
    '<gCBS><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vCBS>0.00</vCBS><vCredPres>0.00</vCredPres><vCredPresCondSus>0.00</vCredPresCondSus></gCBS>';

describe('XSD da NF-e com o Simples Nacional da NT 2026.005', () => {
    it('item do Simples pelo DAS: CST, cClassTrib e gTribSN, sem gIBSCBS', () => {
        expect(envoltorio('TTribNFe', `<CST>000</CST><cClassTrib>000001</cClassTrib><gTribSN>${gIBSSN}${gCBSSN}</gTribSN>`)).toBe(true);
    });

    it('excesso de sublimite: gIBSCBS e gTribSN só com a CBS', () => {
        expect(envoltorio('TTribNFe', `<CST>000</CST><cClassTrib>000001</cClassTrib>${gIBSCBS}<gTribSN>${gCBSSN}</gTribSN>`)).toBe(true);
    });

    it('gTribSN sem gCBSSN é recusado, e o grupo vem depois do gIBSCBS', () => {
        expect(envoltorio('TTribNFe', `<CST>000</CST><cClassTrib>000001</cClassTrib><gTribSN>${gIBSSN}</gTribSN>`)).toBe(false);
        expect(envoltorio('TTribNFe', `<CST>000</CST><cClassTrib>000001</cClassTrib><gTribSN>${gCBSSN}</gTribSN>${gIBSCBS}`)).toBe(false);
    });

    it('total com gTribSN no fim do IBSCBSTot', () => {
        expect(envoltorio('TIBSCBSMonoTot', `${totalSemSN}<gTribSN><vIBSSN>1.23</vIBSSN><vCBSSN>2.50</vCBSSN></gTribSN>`)).toBe(true);
        expect(envoltorio('TIBSCBSMonoTot', totalSemSN)).toBe(true);
    });

    it('tpRegimeIBSCBS vem logo depois do CRT e cAtivSN depois do indBemMovelUsado', () => {
        const leiaute = fs.readFileSync(path.join(dirSchemas, 'leiauteNFe_v4.00.xsd'), 'utf8');
        const crt = leiaute.indexOf('<xs:element name="CRT">');
        const regime = leiaute.indexOf('<xs:element name="tpRegimeIBSCBS" minOccurs="0">');
        const fimEmit = leiaute.indexOf('</xs:sequence>', crt);
        expect(crt).toBeGreaterThan(0);
        expect(regime).toBeGreaterThan(crt);
        expect(regime).toBeLessThan(fimEmit);
        const bem = leiaute.indexOf('<xs:element name="indBemMovelUsado" minOccurs="0">');
        const ativ = leiaute.indexOf('<xs:element name="cAtivSN" minOccurs="0">');
        const di = leiaute.indexOf('<xs:element name="DI" minOccurs="0" maxOccurs="100">');
        expect(ativ).toBeGreaterThan(bem);
        expect(ativ).toBeLessThan(di);
    });
});

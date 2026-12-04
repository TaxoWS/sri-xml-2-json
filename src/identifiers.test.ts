import { describe, it, expect } from 'vitest';
import { Ride } from './index';
import { IDENTIFIER_FIELDS, parseNumberInObject } from './utils';

// 10-digit cedula without leading zero (the value from the 2026-12-04 incident)
// and a 13-digit RUC: both used to be coerced to numbers.
const CEDULA = '2350600025';
const RUC = '1793143709001';
const PRODUCT_CODE = '786102290071';
const AUTH_KEY = '2409202405176815841000120010110001272220000000115';

const wrap = (comprobante: string) =>
  `<?xml version="1.0" encoding="UTF-8"?><autorizacion><estado>AUTORIZADO</estado><numeroAutorizacion>${AUTH_KEY}</numeroAutorizacion><fechaAutorizacion>2026-12-01T10:00:00-05:00</fechaAutorizacion><comprobante><![CDATA[${comprobante}]]></comprobante></autorizacion>`;

const infoTributaria = (codDoc: string) =>
  `<infoTributaria><ambiente>2</ambiente><tipoEmision>1</tipoEmision><razonSocial>EMISOR</razonSocial><ruc>${RUC}</ruc><claveAcceso>${AUTH_KEY}</claveAcceso><codDoc>${codDoc}</codDoc><estab>101</estab><ptoEmi>201</ptoEmi><secuencial>127222</secuencial><dirMatriz>DIR</dirMatriz></infoTributaria>`;

const totalImpuesto = `<codigo>2</codigo><codigoPorcentaje>2</codigoPorcentaje><baseImponible>100.00</baseImponible><valor>12.00</valor>`;

const detalle = `<detalles><detalle><codigoPrincipal>${PRODUCT_CODE}</codigoPrincipal><codigoAuxiliar>${PRODUCT_CODE}</codigoAuxiliar><descripcion>X</descripcion><cantidad>2.000000</cantidad><precioUnitario>50.000000</precioUnitario><descuento>0.00</descuento><precioTotalSinImpuesto>100.00</precioTotalSinImpuesto><impuestos><impuesto><codigo>2</codigo><codigoPorcentaje>2</codigoPorcentaje><tarifa>12.00</tarifa><baseImponible>100.00</baseImponible><valor>12.00</valor></impuesto></impuestos></detalle></detalles>`;

const BILL = wrap(
  `<factura id="comprobante" version="1.1.0">${infoTributaria('01')}<infoFactura><fechaEmision>01/12/2026</fechaEmision><tipoIdentificacionComprador>05</tipoIdentificacionComprador><razonSocialComprador>JUAN</razonSocialComprador><identificacionComprador>${CEDULA}</identificacionComprador><contribuyenteEspecial>5368</contribuyenteEspecial><totalSinImpuestos>100.00</totalSinImpuestos><totalDescuento>0.00</totalDescuento><totalConImpuestos><totalImpuesto>${totalImpuesto}</totalImpuesto></totalConImpuestos><propina>0.00</propina><importeTotal>112.00</importeTotal><moneda>DOLAR</moneda><pagos><pago><formaPago>20</formaPago><total>112.00</total></pago></pagos></infoFactura>${detalle}</factura>`
);

const CREDIT_NOTE = wrap(
  `<notaCredito id="comprobante" version="1.1.0">${infoTributaria('04')}<infoNotaCredito><fechaEmision>01/12/2026</fechaEmision><tipoIdentificacionComprador>05</tipoIdentificacionComprador><razonSocialComprador>JUAN</razonSocialComprador><identificacionComprador>${CEDULA}</identificacionComprador><codDocModificado>01</codDocModificado><numDocModificado>101-201-000127222</numDocModificado><fechaEmisionDocSustento>01/11/2026</fechaEmisionDocSustento><totalSinImpuestos>100.00</totalSinImpuestos><valorModificacion>112.00</valorModificacion><moneda>DOLAR</moneda><totalConImpuestos><totalImpuesto>${totalImpuesto}</totalImpuesto></totalConImpuestos><motivo>X</motivo></infoNotaCredito>${detalle}</notaCredito>`
);

const DEBIT_NOTE = wrap(
  `<notaDebito id="comprobante" version="1.0.0">${infoTributaria('05')}<infoNotaDebito><fechaEmision>01/12/2026</fechaEmision><tipoIdentificacionComprador>04</tipoIdentificacionComprador><razonSocialComprador>EMPRESA</razonSocialComprador><identificacionComprador>${RUC}</identificacionComprador><contribuyenteEspecial>162</contribuyenteEspecial><codDocModificado>12</codDocModificado><numDocModificado>123456789012345</numDocModificado><fechaEmisionDocSustento>01/11/2026</fechaEmisionDocSustento><totalSinImpuestos>100.00</totalSinImpuestos><impuestos><impuesto>${totalImpuesto}</impuesto></impuestos><valorTotal>112.00</valorTotal></infoNotaDebito><motivos><motivo><razon>X</razon><valor>100.00</valor></motivo></motivos></notaDebito>`
);

const RETENTION = wrap(
  `<comprobanteRetencion id="comprobante" version="2.0.0">${infoTributaria('07')}<infoCompRetencion><fechaEmision>01/12/2026</fechaEmision><tipoIdentificacionSujetoRetenido>05</tipoIdentificacionSujetoRetenido><razonSocialSujetoRetenido>JUAN</razonSocialSujetoRetenido><identificacionSujetoRetenido>${CEDULA}</identificacionSujetoRetenido><periodoFiscal>12/2026</periodoFiscal></infoCompRetencion><docsSustento><docSustento><codSustento>10</codSustento><codDocSustento>12</codDocSustento><numDocSustento>123456789012345</numDocSustento><fechaEmisionDocSustento>01/11/2026</fechaEmisionDocSustento><numAutDocSustento>${AUTH_KEY}</numAutDocSustento><pagoLocExt>01</pagoLocExt><totalSinImpuestos>100.00</totalSinImpuestos><importeTotal>112.00</importeTotal><impuestosDocSustento><impuestoDocSustento><codImpuestoDocSustento>2</codImpuestoDocSustento><codigoPorcentaje>2</codigoPorcentaje><baseImponible>100.00</baseImponible><tarifa>12.00</tarifa><valorImpuesto>12.00</valorImpuesto></impuestoDocSustento></impuestosDocSustento><retenciones><retencion><codigo>1</codigo><codigoRetencion>312</codigoRetencion><baseImponible>100.00</baseImponible><porcentajeRetener>1.75</porcentajeRetener><valorRetenido>1.75</valorRetenido></retencion></retenciones><pagos><pago><formaPago>20</formaPago><total>112.00</total></pago></pagos></docSustento></docsSustento></comprobanteRetencion>`
);

// Legacy retention layout (v1.x): <impuestos> parsed through mappingTaxes
const RETENTION_V1 = wrap(
  `<comprobanteRetencion id="comprobante" version="1.0.0">${infoTributaria('07')}<infoCompRetencion><fechaEmision>01/12/2026</fechaEmision><tipoIdentificacionSujetoRetenido>04</tipoIdentificacionSujetoRetenido><razonSocialSujetoRetenido>EMPRESA</razonSocialSujetoRetenido><identificacionSujetoRetenido>${RUC}</identificacionSujetoRetenido><periodoFiscal>12/2026</periodoFiscal></infoCompRetencion><impuestos><impuesto><codigo>1</codigo><codigoRetencion>312</codigoRetencion><baseImponible>100.00</baseImponible><porcentajeRetener>1.75</porcentajeRetener><valorRetenido>1.75</valorRetenido><codDocSustento>12</codDocSustento><numDocSustento>123456789012345</numDocSustento><fechaEmisionDocSustento>01/11/2026</fechaEmisionDocSustento></impuesto></impuestos></comprobanteRetencion>`
);

const SETTLEMENT = wrap(
  `<liquidacionCompra id="comprobante" version="1.1.0">${infoTributaria('03')}<infoLiquidacionCompra><fechaEmision>01/12/2026</fechaEmision><tipoIdentificacionProveedor>05</tipoIdentificacionProveedor><razonSocialProveedor>JUAN</razonSocialProveedor><identificacionProveedor>${CEDULA}</identificacionProveedor><totalSinImpuestos>100.00</totalSinImpuestos><totalDescuento>0.00</totalDescuento><totalConImpuestos><totalImpuesto>${totalImpuesto}</totalImpuesto></totalConImpuestos><importeTotal>112.00</importeTotal><moneda>DOLAR</moneda></infoLiquidacionCompra>${detalle}</liquidacionCompra>`
);

const convert = async (xml: string): Promise<any> =>
  JSON.parse(await new Ride(xml).convertToJson());

describe('identifier fields are always strings', () => {
  it('bill', async () => {
    const r = await convert(BILL);
    expect(r.infoDocumento.identificacionComprador).toBe(CEDULA);
    expect(r.infoDocumento.contribuyenteEspecial).toBe('5368');
    expect(r.infoTributaria.ruc).toBe(RUC);
    expect(r.infoTributaria.estab).toBe('101');
    expect(r.infoTributaria.ptoEmi).toBe('201');
    expect(r.infoTributaria.secuencial).toBe('127222');
    expect(r.infoTributaria.claveAcceso).toBe(AUTH_KEY);
    expect(r.productos[0].codigoPrincipal).toBe(PRODUCT_CODE);
    expect(r.productos[0].codigoAuxiliar).toBe(PRODUCT_CODE);
  });

  it('bill with a 13-digit RUC buyer', async () => {
    const r = await convert(
      BILL.replace(
        `<identificacionComprador>${CEDULA}`,
        `<identificacionComprador>${RUC}`
      )
    );
    expect(r.infoDocumento.identificacionComprador).toBe(RUC);
  });

  it('credit note', async () => {
    const r = await convert(CREDIT_NOTE);
    expect(r.infoDocumento.identificacionComprador).toBe(CEDULA);
    expect(r.infoDocumento.codDocModificado).toBe('01');
    expect(r.infoDocumento.numDocModificado).toBe('101-201-000127222');
    expect(r.productos[0].codigoPrincipal).toBe(PRODUCT_CODE);
  });

  it('credit note with unformatted numDocModificado and 13-digit RUC', async () => {
    const r = await convert(
      CREDIT_NOTE.replace(
        `<identificacionComprador>${CEDULA}`,
        `<identificacionComprador>${RUC}`
      ).replace('101-201-000127222', '123456789012345')
    );
    expect(r.infoDocumento.identificacionComprador).toBe(RUC);
    expect(r.infoDocumento.numDocModificado).toBe('123456789012345');
  });

  it('debit note', async () => {
    const r = await convert(DEBIT_NOTE);
    expect(r.infoDocumento.identificacionComprador).toBe(RUC);
    expect(r.infoDocumento.contribuyenteEspecial).toBe('162');
    expect(r.infoDocumento.codDocModificado).toBe('12');
    expect(r.infoDocumento.numDocModificado).toBe('123456789012345');
    expect(r.infoTributaria.ruc).toBe(RUC);
  });

  it('retention (v2 docsSustento)', async () => {
    const r = await convert(RETENTION);
    expect(r.infoDocumento.identificacionSujetoRetenido).toBe(CEDULA);
    const doc = r.docsSustento[0];
    expect(doc.codSustento).toBe('10');
    expect(doc.codDocSustento).toBe('12');
    expect(doc.numDocSustento).toBe('123456789012345');
    expect(doc.numAutDocSustento).toBe(AUTH_KEY);
  });

  it('retention (v1 impuestos) with a 13-digit RUC', async () => {
    const r = await convert(RETENTION_V1);
    expect(r.infoDocumento.identificacionSujetoRetenido).toBe(RUC);
    const [tax] = r.impuestos;
    expect(tax.codDocSustento).toBe('12');
    expect(tax.numDocSustento).toBe('123456789012345');
  });

  it('purchase settlement', async () => {
    const r = await convert(SETTLEMENT);
    expect(r.infoDocumento.identificacionProveedor).toBe(CEDULA);
    expect(r.productos[0].codigoPrincipal).toBe(PRODUCT_CODE);
  });
});

describe('amounts, quantities and catalog codes stay numeric', () => {
  it('bill', async () => {
    const r = await convert(BILL);
    expect(r.infoDocumento.totalSinImpuestos).toBe(100);
    expect(r.infoDocumento.importeTotal).toBe(112);
    expect(r.productos[0].cantidad).toBe(2);
    expect(r.productos[0].precioUnitario).toBe(50);
    expect(r.productos[0].precioTotalSinImpuesto).toBe(100);
  });

  it('credit note', async () => {
    const r = await convert(CREDIT_NOTE);
    expect(r.infoDocumento.valorModificacion).toBe(112);
    expect(r.productos[0].cantidad).toBe(2);
  });

  it('debit note', async () => {
    const r = await convert(DEBIT_NOTE);
    expect(r.infoDocumento.totalSinImpuestos).toBe(100);
    expect(r.infoDocumento.valorTotal).toBe(112);
  });

  it('retention', async () => {
    const r = await convert(RETENTION);
    const doc = r.docsSustento[0];
    expect(doc.importeTotal).toBe(112);
    expect(doc.retenciones[0].valorRetenido).toBe(1.75);
    expect(doc.retenciones[0].porcentajeRetener).toBe(1.75);
    expect(doc.retenciones[0].codigoRetencion).toBe(312);
  });

  it('settlement', async () => {
    const r = await convert(SETTLEMENT);
    expect(r.infoDocumento.importeTotal).toBe(112);
    expect(r.productos[0].precioUnitario).toBe(50);
  });
});

describe('parseNumberInObject', () => {
  it('keeps every identifier field as string at any depth', () => {
    for (const field of IDENTIFIER_FIELDS) {
      const out = parseNumberInObject({ nested: { [field]: CEDULA } });
      expect(out.nested[field]).toBe(CEDULA);
    }
  });

  it('still converts amounts', () => {
    expect(parseNumberInObject({ valor: '12.50', cantidad: '3' })).toEqual({
      valor: 12.5,
      cantidad: 3,
    });
  });
});

import {
  billPropertyMap,
  commonPropertyMap,
  transformTaxesName,
  transformTaxesPercentage,
  transformTypeEmission,
  transformTypeEnvironment,
} from './mapping';

const FORMAT_NUMERIC_EXPECT = /^(0|0\.\d+|[1-9]\d*(\.\d+)?)$/;

/**
 * SRI fields that identify something (a person, a company, a document, a
 * product). They are digit strings by nature and must NEVER be coerced to
 * numbers: a cedula/RUC compared against a VARCHAR column as a number forces an
 * implicit cast (full table scan), and the type would otherwise depend on the
 * value ("0990000000001" stayed a string, "2350600025" became a number).
 *
 * Catalog codes (codigo, codigoPorcentaje, formaPago, codigoRetencion, ...) are
 * intentionally NOT listed: they remain numeric as in previous versions.
 */
export const IDENTIFIER_FIELDS: ReadonlySet<string> = new Set([
  // Buyer / supplier / subject identification
  'identificacionComprador',
  'identificacionSujetoRetenido',
  'identificacionProveedor',
  'identificacionDestinatario',
  'rucTransportista',
  'ruc',
  // Document numbering and authorization
  'estab',
  'ptoEmi',
  'secuencial',
  'claveAcceso',
  'numeroAutorizacion',
  'numAutDocSustento',
  'numDocSustento',
  'numDocModificado',
  'codDocSustento',
  'codDocModificado',
  'codSustento',
  // Tax-authority registrations
  'contribuyenteEspecial',
  'agenteRetencion',
  // Product codes
  'codigoPrincipal',
  'codigoAuxiliar',
  'codigoInterno',
  'codigoAdicional',
]);


export const parseNumberInObject = (obj: any) => {
  // Subárboles que se devuelven tal cual vienen en el XML, sin convertir a número.
  // `detallesAdicionales` trae texto libre del emisor (IMEI, series, códigos
  // internos): convertirlo perdía decimales ("166.00" → 166) y volvía el tipo
  // impredecible (número o string según el contenido).
  const RAW_SUBTREES = ['detallesAdicionales'];

  Object.keys(obj).forEach((key) => {
    if (RAW_SUBTREES.includes(key)) {
      return;
    }
    if (typeof obj[key] === 'object') {
      parseNumberInObject(obj[key]);
    } else {
      if (typeof obj[key] === 'string') {
        const trimmedValue = obj[key].trim();
        if (
          FORMAT_NUMERIC_EXPECT.test(trimmedValue) &&
          !IDENTIFIER_FIELDS.has(key) &&
          trimmedValue.length <= 15
        ) {
          obj[key] = parseFloat(trimmedValue);
        }
      }
    }
  });
  return obj;
};

export const mappingExtraInfo = (receipt: any) => {
  if (
    !receipt.factura.infoAdicional ||
    !receipt.factura.infoAdicional.campoAdicional
  ) {
    return undefined;
  }

  const campoAdicional = Array.isArray(
    receipt.factura.infoAdicional.campoAdicional
  )
    ? receipt.factura.infoAdicional.campoAdicional
    : [receipt.factura.infoAdicional.campoAdicional];
  const result = campoAdicional.map((item: any) => {
    const newItem = {
      nombre: item.$.nombre,
      valor: item._,
    };
    return parseNumberInObject(newItem);
  });
  return result;
};
export const mappingExtraInfoDocs = (receipt: any) => {
  if (!receipt.infoAdicional || !receipt.infoAdicional.campoAdicional) {
    return undefined;
  }

  const campoAdicional = Array.isArray(receipt.infoAdicional.campoAdicional)
    ? receipt.infoAdicional.campoAdicional
    : [receipt.infoAdicional.campoAdicional];
  const result = campoAdicional.map((item: any) => {
    const newItem = {
      nombre: item.$.nombre,
      valor: item._,
    };
    return parseNumberInObject(newItem);
  });
  return result;
};

export const removeUnwantedProperties = (object: any, properties: string[]) => {
  properties.forEach((property) => {
    delete object[property];
  });
};

export const removeUnusedProperties = (object: any, properties: string[]) => {
  properties.forEach(prop => {
    if (object.hasOwnProperty(prop)) {
      delete object[prop];
    }
  });
  return object;
}

export const mappingTaxes = (taxes: any) => {
  if (!taxes) {
    return undefined;
  }
  const taxItems = Array.isArray(taxes.impuesto)
    ? taxes.impuesto
    : [taxes.impuesto];
  const newTaxes = taxItems.map((item: any) => {
    const newItem = {
      ...parseNumberInObject(item),
    };
    return newItem;
  });
  return newTaxes;
};

const mapSingleTax = (impuesto: any) => ({
  ...impuesto,
  [billPropertyMap.name]: transformTaxesName[impuesto.codigo],
  [billPropertyMap.percentage]:
    transformTaxesPercentage[impuesto.codigoPorcentaje],
});

/**
 * Impuestos de un `<detalle>`. El SRI envía un `<impuesto>` único como objeto y
 * varios (p. ej. ICE + IVA) como array; el nodo puede además faltar o venir
 * vacío. Se conserva la forma de entrada: objeto para uno, array para varios,
 * `{}` cuando no hay impuesto detallado.
 */
export const mapProductTaxes = (item: any) => {
  const rawImpuesto = item?.impuestos?.impuesto;
  if (!rawImpuesto) return {};

  return Array.isArray(rawImpuesto)
    ? rawImpuesto.map(mapSingleTax)
    : mapSingleTax(rawImpuesto);
};

export const mappingProducts = (details: any) => {
  const detalle = Array.isArray(details.detalle)
    ? details.detalle
    : [details.detalle];

  // map products

  return detalle.map((item: any) => {
    // Parse numbers in the item
    const parsedItem = parseNumberInObject(item);
    // Transform tax information
    const taxInfo = mapProductTaxes(item);

    return {
      ...item,
      ...parsedItem,
      [billPropertyMap.taxes]: taxInfo,
    };
  });
};

export const mapTaxInfo = (totalWithTaxes: any) => {
  const isMultipleTax = Array.isArray(totalWithTaxes.totalImpuesto);
  const taxInfo = isMultipleTax
    ? totalWithTaxes.totalImpuesto.map((item: any) => {
        return {
          ...item,
          [billPropertyMap.name]: transformTaxesName[item.codigo],
          [billPropertyMap.percentage]:
            transformTaxesPercentage[item.codigoPorcentaje],
        };
      })
    : [
        {
          ...totalWithTaxes.totalImpuesto,
          [billPropertyMap.name]:
            transformTaxesName[totalWithTaxes.totalImpuesto.codigo],
          [billPropertyMap.percentage]:
            transformTaxesPercentage[
              totalWithTaxes.totalImpuesto.codigoPorcentaje
            ],
        },
      ];

  return taxInfo;
};

export const mappingInfoTax = (infoTributaria: any) => {
  const { ambiente, tipoEmision } = infoTributaria;

  return {
    ...infoTributaria,
    [commonPropertyMap.environment]: transformTypeEnvironment[ambiente],
    [commonPropertyMap.typeEmission]: transformTypeEmission[tipoEmision],
  };
};

export const transformTaxInfo = (receipt: any): object | undefined => {
  if (!receipt?.infoTributaria) {
    return undefined;
  }

  const {
    ambiente,
    tipoEmision,
    ruc,
    claveAcceso,
    codDoc,
    razonSocial,
    nombreComercial,
    estab,
    ptoEmi,
    secuencial,
    dirMatriz,
  } = receipt.infoTributaria;

  return {
    ambiente,
    tipoEmision,
    ruc,
    claveAcceso,
    codDoc,
    razonSocial,
    nombreComercial,
    estab,
    ptoEmi,
    secuencial,
    dirMatriz,
  };
};

interface Receipt {
  $: {
    version: string;
  };
}

export const mapVersionInfo = (
  receipt: Receipt
): { documentVersion: string } | '1.0' => {
  const { version: documentVersion } = receipt.$;

  return documentVersion ? { documentVersion } : '1.0';
};

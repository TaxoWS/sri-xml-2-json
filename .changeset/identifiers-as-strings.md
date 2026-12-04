---
"taxo-sri-xml-2-json": minor
---

fix: los campos identificadores del SRI se devuelven siempre como **string**, nunca como número.

Antes, `parseNumberInObject` convertía con `parseFloat` cualquier valor con forma numérica, así que el tipo de un identificador dependía de su valor: `identificacionComprador` `"2350600025"` llegaba como número y `"0990000000001"` como string (por el cero inicial). Un identificador numérico comparado contra una columna VARCHAR obliga a un cast implícito en MySQL y provoca un full scan (incidente 2026-12-04).

Campos que ahora son siempre string: `identificacionComprador`, `identificacionSujetoRetenido`, `identificacionProveedor`, `identificacionDestinatario`, `rucTransportista`, `ruc`, `estab`, `ptoEmi`, `secuencial`, `claveAcceso`, `numeroAutorizacion`, `numAutDocSustento`, `numDocSustento`, `numDocModificado`, `codDocSustento`, `codDocModificado`, `codSustento`, `contribuyenteEspecial`, `agenteRetencion`, `codigoPrincipal`, `codigoAuxiliar`, `codigoInterno`, `codigoAdicional`. La lista se exporta como `IDENTIFIER_FIELDS` en `utils`.

Montos, cantidades, tarifas y códigos de catálogo (`codigo`, `codigoPorcentaje`, `formaPago`, `codigoRetencion`, ...) se convierten igual que antes.

Cambio de comportamiento: los consumidores que tratasen alguno de esos campos como número (aritmética, `===` contra un número, `toFixed`) deben convertirlo explícitamente (`Number(valor)`); los que lo usen como filtro de base de datos ahora reciben el tipo correcto.

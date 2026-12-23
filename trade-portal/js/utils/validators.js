import { ENUMS, APP_CONFIG } from '../config/app.config.js';

export function required(value, name) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return `${name} is required`;
  }
  return '';
}
export function email(value) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())) return 'Valid email is required';
  return '';
}
export function password(value) {
  const v = String(value || '');
  if (v.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Password must include letters and numbers';
  return '';
}
export function ntn(value) {
  if (!/^\d{6,8}-\d{1,2}$/.test(String(value || '').trim())) return 'NTN must be formatted like 1234567-8';
  return '';
}
export function cnic(value) {
  if (!/^\d{5}-\d{7}-\d{1}$/.test(String(value || '').trim())) return 'CNIC must be formatted like 35201-1234567-1';
  return '';
}
export function hsCode(value) {
  if (!/^\d{4}(\.\d{2,6})?$/.test(String(value || '').trim())) return 'HS Code must be 4 digits, optionally followed by .XX';
  return '';
}
export function positiveNumber(value, name) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return `${name} must be greater than 0`;
  return '';
}
export function nonNegativeNumber(value, name) {
  const n = Number(value);
  if (value === '' || value === null || value === undefined || !Number.isFinite(n) || n < 0) {
    return `${name} must be a non-negative number`;
  }
  return '';
}
export function oneOf(value, allowed, name) {
  return allowed.includes(value) ? '' : `${name} must be one of: ${allowed.join(', ')}`;
}
export function validateFile(file) {
  if (!file) return 'Select a file to upload';
  if (file.size > APP_CONFIG.maxUploadBytes) return 'File exceeds the 10 MB limit';
  if (file.type && !APP_CONFIG.allowedFileTypes.includes(file.type)) {
    return 'File type not allowed. Upload PDF, JPG, PNG, or DOCX';
  }
  return '';
}
export function validateDeclaration(decl, items) {
  const errors = {};
  const requiredFields = [
    ['declarationType', 'Declaration type'], ['importerExporterName', 'Importer/Exporter name'],
    ['ntn', 'NTN'], ['cnic', 'CNIC'], ['companyName', 'Company name'], ['address', 'Address'],
    ['portOfLoading', 'Port of loading'], ['portOfDischarge', 'Port of discharge'], ['currency', 'Currency']
  ];
  for (const [key, name] of requiredFields) {
    const message = required(decl[key], name);
    if (message) errors[key] = message;
  }
  if (decl.declarationType === 'import' && !decl.countryOfOrigin) errors.countryOfOrigin = 'Country of origin is required for import';
  if (decl.declarationType === 'export' && !decl.countryOfDestination) errors.countryOfDestination = 'Country of destination is required for export';
  if (errors.ntn === undefined) { const m = ntn(decl.ntn); if (m) errors.ntn = m; }
  if (!errors.cnic) { const m = cnic(decl.cnic); if (m) errors.cnic = m; }
  for (const key of ['freightCharges', 'insuranceCharges', 'additionalCharges', 'exchangeRate']) {
    const m = nonNegativeNumber(decl[key] ?? 0, key.replace(/([A-Z])/g, ' $1'));
    if (m) errors[key] = m;
  }
  if (!Array.isArray(items) || items.length === 0) {
    errors.items = 'At least one goods line item is required';
  } else {
    items.forEach((item, index) => {
      const prefix = `item[${index}]`;
      if (required(item.hsCode, 'HS Code')) errors[prefix + '.hsCode'] = 'HS Code is required';
      else if (hsCode(item.hsCode)) errors[prefix + '.hsCode'] = hsCode(item.hsCode);
      if (required(item.goodsDescription, 'Goods description')) errors[prefix + '.goodsDescription'] = 'Goods description is required';
      if (required(item.unit, 'Unit')) errors[prefix + '.unit'] = 'Unit is required';
      const q = positiveNumber(item.quantity, 'Quantity'); if (q) errors[prefix + '.quantity'] = q;
      const p = nonNegativeNumber(item.unitPrice, 'Unit price'); if (p) errors[prefix + '.unitPrice'] = p;
    });
  }
  return errors;
}
export function validateChallanCharges(charges) {
  const keys = ['dutyAmount', 'salesTax', 'additionalCustomsDuty', 'regulatoryDuty', 'otherCharges'];
  const errors = {};
  for (const key of keys) {
    const m = nonNegativeNumber(charges[key] ?? 0, key.replace(/([A-Z])/g, ' $1'));
    if (m) errors[key] = m;
  }
  if (!charges.dueDate) errors.dueDate = 'Due date is required';
  return errors;
}
export function validateChangedEnum(current, next, allowed) {
  if (!allowed.includes(current)) return `Invalid current status: ${current}`;
  if (!allowed.includes(next)) return `Invalid target status: ${next}`;
  return '';
}

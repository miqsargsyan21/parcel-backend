import { toFloatOrNull, sqftToSqm, normalizeString } from './transform.js';

export function normalizeProjectInput(body = {}) {
  const out = {
    projectName: normalizeString(body.projectName) || normalizeString(body.name),
    address: normalizeString(body.address) || normalizeString(body.address_line1),
    city: normalizeString(body.city),
    state: normalizeString(body.state),
    postalCode: normalizeString(body.postalCode) || normalizeString(body.zip),
    zoningCode: normalizeString(body.zoningCode || body.zoning_code),
    zoneType: normalizeString(body.zoneType || body.zone_type),
    parcelNumber: normalizeString(body.parcelNumber || body.apn),
    areaSqM: body.areaSqM ?? sqftToSqm(body.lot_size_sqft || body.area_sqft),
    latitude: toFloatOrNull(body.latitude ?? body.lat),
    longitude: toFloatOrNull(body.longitude ?? body.lon),
    notes: normalizeString(body.notes)
  };

  if (out.zoningCode) out.zoningCode = out.zoningCode.toUpperCase();

  Object.keys(out).forEach(k => (out[k] === null || out[k] === undefined) && delete out[k]);
  return out;
}

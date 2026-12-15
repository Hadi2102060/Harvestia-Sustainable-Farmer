import { describe, expect, it } from 'vitest';
import { validateNasaDataRequest } from '../../supabase/functions/nasa-data/validation';

describe('validateNasaDataRequest', () => {
  it('accepts a supported NASA POWER request with bounded coordinates and parameters', () => {
    expect(validateNasaDataRequest({
      dataType: 'NASA_POWER',
      latitude: 23.81,
      longitude: 90.41,
      parameters: ['T2M', 'RH2M', 'GWETROOT', 'PRECTOTCORR'],
    })).toMatchObject({
      dataType: 'NASA_POWER',
      latitude: 23.81,
      longitude: 90.41,
    });
  });

  it('requires coordinates for live point products', () => {
    expect(validateNasaDataRequest({ dataType: 'MODIS' })).toBeNull();
    expect(validateNasaDataRequest({ dataType: 'SMAP' })).toBeNull();
    expect(validateNasaDataRequest({ dataType: 'GPM_IMERG' })).toBeNull();
    expect(validateNasaDataRequest({ dataType: 'NASA_POWER_SOIL_MOISTURE' })).toBeNull();
    expect(validateNasaDataRequest({ dataType: 'NASA_POWER_PRECIPITATION' })).toBeNull();
    expect(validateNasaDataRequest({
      dataType: 'NASA_POWER_SOIL_MOISTURE',
      latitude: 23.81,
      longitude: 90.41,
    })).not.toBeNull();
    expect(validateNasaDataRequest({
      dataType: 'SMAP',
      latitude: 23.81,
      longitude: 90.41,
    })).not.toBeNull();
    expect(validateNasaDataRequest({
      dataType: 'GPM_IMERG',
      latitude: 23.81,
      longitude: 90.41,
    })).not.toBeNull();
  });

  it('limits GPM IMERG requests to one month of half-hourly granules', () => {
    expect(validateNasaDataRequest({
      dataType: 'GPM_IMERG',
      latitude: 23.81,
      longitude: 90.41,
      startDate: '2026-01-01',
      endDate: '2026-02-15',
    })).toBeNull();
  });

  it.each([
    { dataType: 'NASA_POWER', latitude: 91, longitude: 90 },
    { dataType: 'NASA_POWER', latitude: 23, longitude: 181 },
    { dataType: 'NASA_POWER', latitude: 23, longitude: 90, parameters: ['NOT_A_POWER_PARAM'] },
    { dataType: 'NASA_POWER', latitude: 23, longitude: 90, startDate: '2026-02-30' },
    { dataType: 'NASA_POWER', latitude: 23, longitude: 90, startDate: '2026-10-01', endDate: '2026-09-01' },
    { dataType: 'NASA_POWER', latitude: 23, longitude: 90, startDate: '2024-01-01', endDate: '2026-01-01' },
    { dataType: 'UNKNOWN' },
  ])('rejects invalid request %#', (request) => {
    expect(validateNasaDataRequest(request)).toBeNull();
  });
});

import { Body, Ecliptic, EclipticGeoMoon, GeoVector, SiderealTime, e_tilt, type AstroTime } from 'astronomy-engine';
import { normalizeDegrees, type Planet } from './zodiac.ts';

const RAD = Math.PI / 180;
const centuries = (t: AstroTime): number => t.tt / 36525;

/** Lahiri (Chitrapaksha) ayanamsa plus nutation, matched to Swiss Ephemeris. */
export function lahiriAyanamsa(t: AstroTime): number {
  const T = centuries(t);
  return 23.857092 + (5028.796195 * T + 1.1054348 * T * T) / 3600 + e_tilt(t).dpsi / 3600;
}

/** Tropical longitudes in degrees. Rahu is the mean node and Ketu is opposite it. */
export function tropicalLongitudes(t: AstroTime): Record<Planet, number> {
  const T = centuries(t);
  const geocentric = (body: Body): number => Ecliptic(GeoVector(body, t, true)).elon;
  const rahu = normalizeDegrees(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + e_tilt(t).dpsi / 3600);
  return {
    Su: geocentric(Body.Sun),
    Mo: moonLongitude(t),
    Ma: geocentric(Body.Mars),
    Me: geocentric(Body.Mercury),
    Ju: geocentric(Body.Jupiter),
    Ve: geocentric(Body.Venus),
    Sa: geocentric(Body.Saturn),
    Ra: rahu,
    Ke: normalizeDegrees(rahu + 180),
  };
}

export const moonLongitude = (t: AstroTime): number => EclipticGeoMoon(t).lon;

/** Tropical longitude of the ascendant in degrees. */
export function tropicalAscendant(t: AstroTime, latitude: number, longitude: number): number {
  const obliquity = e_tilt(t).tobl * RAD;
  const localSidereal = normalizeDegrees(SiderealTime(t) * 15 + longitude) * RAD;
  return normalizeDegrees(
    Math.atan2(
      Math.cos(localSidereal),
      -(Math.sin(localSidereal) * Math.cos(obliquity) + Math.tan(latitude * RAD) * Math.sin(obliquity)),
    ) / RAD,
  );
}

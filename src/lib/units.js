// Unit conversion. Every unit (except temperature) is a factor to one base unit of its kind.
export const CATEGORIES = {
  Length: { base: 'm', units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, 'µm': 1e-6, nm: 1e-9, mile: 1609.344, yard: 0.9144, ft: 0.3048, inch: 0.0254, 'nautical mile': 1852 } },
  Mass: { base: 'kg', units: { kg: 1, g: 0.001, mg: 1e-6, tonne: 1000, lb: 0.45359237, oz: 0.028349523125, 'atomic mass unit': 1.66053906660e-27 } },
  Time: { base: 's', units: { s: 1, ms: 0.001, min: 60, hour: 3600, day: 86400, week: 604800, year: 31557600 } },
  Area: { base: 'm²', units: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, 'mm²': 1e-6, hectare: 10000, acre: 4046.8564224, 'ft²': 0.09290304, 'in²': 0.00064516 } },
  Volume: { base: 'L', units: { L: 1, mL: 0.001, 'm³': 1000, 'cm³': 0.001, 'US gallon': 3.785411784, 'UK gallon': 4.54609, 'ft³': 28.316846592, 'in³': 0.016387064 } },
  Speed: { base: 'm/s', units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 1852 / 3600, 'ft/s': 0.3048 } },
  Force: { base: 'N', units: { N: 1, kN: 1000, kgf: 9.80665, lbf: 4.4482216152605, dyne: 1e-5 } },
  Pressure: { base: 'Pa', units: { Pa: 1, kPa: 1000, MPa: 1e6, bar: 1e5, atm: 101325, mmHg: 133.322387415, torr: 101325 / 760, psi: 6894.757293168 } },
  Energy: { base: 'J', units: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, kWh: 3.6e6, eV: 1.602176634e-19, BTU: 1055.05585262, 'ft·lbf': 1.3558179483314 } },
  Power: { base: 'W', units: { W: 1, kW: 1000, MW: 1e6, 'hp (mechanical)': 745.69987158227, 'BTU/h': 0.29307107 } },
  Angle: { base: 'rad', units: { rad: 1, degree: Math.PI / 180, gradian: Math.PI / 200, revolution: 2 * Math.PI } },
  Temperature: { base: 'K', units: { '°C': 0, K: 0, '°F': 0 } }
}

const toKelvin = { '°C': (x) => x + 273.15, K: (x) => x, '°F': (x) => ((x - 32) * 5) / 9 + 273.15 }
const fromKelvin = { '°C': (x) => x - 273.15, K: (x) => x, '°F': (x) => ((x - 273.15) * 9) / 5 + 32 }

export function convert(category, value, from, to) {
  const cat = CATEGORIES[category]
  if (!cat || !(from in cat.units) || !(to in cat.units) || !Number.isFinite(value)) return null
  if (category === 'Temperature') return fromKelvin[to](toKelvin[from](value))
  return (value * cat.units[from]) / cat.units[to]
}

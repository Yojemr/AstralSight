import { atlasAsset } from '../../../shared/atlasAssets'
import { groups } from './asterisms.json'
import { deep } from './deepCatalog.json'

const names = {
  M1: 'Nebulosa del Cangrejo', M8: 'Laguna', M13: 'Gran Cúmulo de Hércules', M16: 'Águila',
  M17: 'Omega', M20: 'Trífida', M27: 'Mancuerna', M33: 'Galaxia del Triángulo',
  M44: 'Pesebre', M45: 'Pléyades', M51: 'Remolino', M57: 'Anillo', M64: 'Ojo Negro',
  M81: 'Galaxia de Bode', M82: 'Cigarro', M97: 'Búho', M101: 'Molinete',
  M6: 'Mariposa', M7: 'Cúmulo de Ptolomeo', M11: 'Patos Salvajes', M24: 'Nube estelar de Sagitario',
  M40: 'Winnecke 4', M43: 'Nebulosa de De Mairan', M63: 'Girasol', M76: 'Pequeña Mancuerna',
  M83: 'Molinete Austral', C4: 'Iris', C6: 'Ojo de Gato', C11: 'Burbuja', C12: 'Fuegos Artificiales',
  C19: 'Capullo', C24: 'Perseo A', C27: 'Creciente', C32: 'Ballena', C34: 'Velo occidental',
  C38: 'Aguja', C41: 'Híades', C49: 'Roseta', C55: 'Saturno', C57: 'Galaxia de Barnard',
  C60: 'Antenas', C61: 'Antenas', C94: 'Joyero', C99: 'Saco de Carbón',
  C9: 'Cueva', C14: 'Doble Cúmulo', C20: 'Norteamérica', C33: 'Velo oriental',
  C63: 'Hélice', C80: 'Omega Centauri', C92: 'Carina', C106: '47 Tucanae',
}
const types = {
  G: 'Galaxia', Neb: 'Nebulosa', OCl: 'Cúmulo abierto', 'Cl+N': 'Cúmulo con nebulosa',
  '*Ass': 'Asociación estelar', PN: 'Nebulosa planetaria', GCl: 'Cúmulo globular',
  SNR: 'Remanente de supernova', HII: 'Región de hidrógeno ionizado', RfN: 'Nebulosa de reflexión',
  Other: 'Asterismo', DrkN: 'Nebulosa oscura', '**': 'Estrella doble',
  PSR: 'Púlsar', QSO: 'Cuásar', RSG: 'Supergigante roja', Exo: 'Exoplaneta',
}
const insights = {
  G: 'La luz de las estrellas y la emisión del polvo dibujan estructuras distintas en el infrarrojo.',
  Neb: 'En el infrarrojo se distinguen zonas de polvo que en luz visible pueden parecer oscuras.',
  OCl: 'Sus estrellas nacieron de una misma nube y pueden dispersarse con el paso del tiempo.',
  'Cl+N': 'Las estrellas jóvenes iluminan parte del gas que las rodea.',
  '*Ass': 'El patrón aparente cambia al observarlo con distinto aumento.',
  PN: 'Su nombre viene de su aspecto en antiguos telescopios. El gas procede de una estrella al final de su vida.',
  GCl: 'La gravedad mantiene unidas a sus estrellas en una distribución casi esférica.',
  SNR: 'El material expulsado por la explosión sigue expandiéndose por el espacio interestelar.',
  HII: 'La radiación ultravioleta de estrellas calientes separa los electrones del hidrógeno.',
  RfN: 'El polvo dispersa la luz de estrellas vecinas.',
  DrkN: 'El polvo oculta la luz visible de estrellas situadas detrás de la nube.',
  Other: 'Sus cuatro estrellas parecen cercanas desde la Tierra, aunque se encuentran a distintas distancias.',
  '**': 'Este par de estrellas también se conoce como Winnecke 4.',
  PSR: 'En el centro de la nebulosa del Cangrejo, una estrella de neutrones gira unas 30 veces por segundo.',
  QSO: 'Su brillo proviene de la materia que cae hacia el agujero negro central de una galaxia activa.',
  RSG: 'Su brillo varía con el tiempo. Marca uno de los hombros de Orión.',
  Exo: 'Completa una órbita en unos 6,1 días terrestres. La imagen muestra el campo de la estrella anfitriona.',
}
const sources = {
  Exo: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
  QSO: 'https://simbad.cds.unistra.fr/simbad/sim-id?Ident=3C+273',
  PSR: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/',
  RSG: 'https://science.nasa.gov/universe/stars/betelgeuse/',
  M102: 'https://science.nasa.gov/image-detail/ngc5866/',
}
const regions = Object.values(groups)
const byAbbr = Object.fromEntries(regions.map(group => [group.abbr, group]))
const months = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
const number = n => n.toLocaleString('es-CO', { maximumFractionDigits: 2 })
const history = {
  And: 'En la tradición griega, Andrómeda es la hija de Casiopea y Cefeo.',
  Per: 'En la mitología griega, Perseo rescata a Andrómeda del monstruo marino.',
  Cep: 'Representa al rey Cefeo, padre de Andrómeda en el mito griego.',
  Peg: 'Su figura recuerda al caballo alado del mito de Perseo.',
  Ser: 'Se divide en dos regiones, la cabeza y la cola, separadas por Ofiuco.',
  Oph: 'En los atlas tradicionales sostiene la serpiente que cruza a ambos lados de su figura.',
  UMi: 'Polaris, cerca del polo norte celeste, marca el extremo de la cola de la osa.',
  Car: 'Formaba parte de la antigua nave Argo, junto con Vela y Popa.',
  Pup: 'Representa la parte trasera de la antigua nave Argo.',
  Vel: 'Sus estrellas dibujan las velas de la antigua nave Argo.',
  Men: 'Su nombre recuerda la montaña de la Mesa, en Sudáfrica.',
  Oct: 'El octante es un instrumento de navegación. Esta región contiene el polo sur celeste.',
  Com: 'Su figura se asocia con la ofrenda de cabello de la reina Berenice II.',
  Lyr: 'La tradición griega la relaciona con el instrumento de Orfeo.',
  Gem: 'Cástor y Pólux marcan las cabezas de los gemelos de la tradición griega.',
}

function origin(abbr) {
  if (history[abbr]) return history[abbr]
  if ('Ant Cae Cir For Hor Mic Nor Pic Pyx Ret Scl Tel'.split(' ').includes(abbr)) {
    return 'Nicolas-Louis de Lacaille la incorporó al mapa del cielo austral en el siglo XVIII.'
  }
  if ('CVn Lac LMi Lyn Sct Sex Vul'.split(' ').includes(abbr)) {
    return 'Johannes Hevelius la incluyó en su atlas celeste, publicado en 1690.'
  }
  if (['Cam', 'Col', 'Mon'].includes(abbr)) {
    return 'Aparece en los mapas celestes de Petrus Plancius, cartógrafo de los Países Bajos.'
  }
  if ('Aps Cha Dor Gru Hyi Ind Mus Pav Phe TrA Tuc Vol'.split(' ').includes(abbr)) {
    return 'Su historia en los atlas europeos está ligada a los viajes neerlandeses por los mares del sur a finales del siglo XVI.'
  }
  if (abbr === 'Cru') return 'Los astrónomos de la Antigüedad situaban sus estrellas en Centauro.'
  return 'Forma parte de las figuras del cielo que Claudio Ptolomeo recogió en el Almagesto en el siglo II.'
}

function figure(id, group) {
  const { abbr, latin, ra, dec, stars } = group
  const name = group.name
  const brightest = stars.reduce((a, b) => a.mag < b.mag ? a : b)
  // At the September equinox RA 0h crosses the meridian around local solar midnight.
  const month = months[Math.floor((ra / 360 * 365.2422 + 265) % 365.2422 / 365.2422 * 12)]
  const page = latin.replace('Boötes', 'Bootes').replace('Corona Austrina', 'Corona Australis').replaceAll(' ', '_')
  return {
    id, name, type: 'Constelación', region: 'Constelaciones',
    keywords: [abbr, latin, ...stars.map(s => s.name)].join(' '),
    facts: {
      detail: latin + ' (' + abbr + '). ' + origin(abbr),
      curiosity: (brightest.name || 'HIP ' + brightest.hip) + ' es la estrella de mayor brillo aparente del trazado, con magnitud ' + number(brightest.mag) + '.',
      source: 'https://ase.exopla.net/index.php/' + page,
    },
    observing: 'Centro del trazado en el hemisferio celeste ' + (dec >= 0 ? 'norte' : 'sur') +
      '. Culmina cerca de la medianoche solar en ' + month + ', si es visible desde tu latitud.',
  }
}

function field(id, data) {
  const { type, code, abbr, alias, ngc, mag, major } = data
  const region = code?.startsWith('M') ? 'Messier' : code ? 'Caldwell' : 'Otros'
  const reference = code && !/^[CM]0/.test(ngc) ? ngc : ''
  const label = [code, names[code] || reference].filter(Boolean).join(' · ')
  const area = ({ Se1: 'Serpiente (cabeza)', Se2: 'Serpiente (cola)' })[abbr] ?? byAbbr[abbr]?.name ?? abbr
  return {
    id, region, code, name: data.name || label,
    type: ({ C14: 'Doble cúmulo abierto', M24: 'Nube estelar' })[code] || types[type],
    constellation: area,
    keywords: [alias, reference, area, abbr, code && region + ' ' + code.slice(1)].join(' '),
    facts: {
      detail: [reference, area, mag != null && type !== 'RSG' && 'Magnitud visual ' + number(mag),
        major && 'Eje mayor ' + number(major) + '′'].filter(Boolean).join(' · '),
      curiosity: code === 'M102' ? 'Su identificación histórica es discutida. Aquí se sigue la identificación de Hubble con NGC 5866.' : insights[type],
      source: sources[code] || sources[type] || 'https://github.com/mattiaverga/OpenNGC',
    },
  }
}

function merge(base, entries, describe) {
  const known = new Map(base.map(item => [item.id, { ...item, region: 'Otros' }]))
  for (const [id, data] of Object.entries(entries)) {
    const previous = known.get(id)
    const item = describe(id, data)
    const survey = {
      image: atlasAsset('survey/' + id + '.jpg'),
      title: 'Campo infrarrojo · ' + number(data.fov) + '° de ancho',
      source: 'https://alasky.cds.unistra.fr/AllWISE/RGB-W4-W2-W1/properties',
      credit: 'AllWISE · NASA/JPL-Caltech/IPAC · HiPS CDS, Université de Strasbourg/CNRS',
      license: { label: 'ODbL 1.0', href: 'https://opendatacommons.org/licenses/odbl/1-0/' },
    }
    known.set(id, {
      ...previous, ...item, extended: !previous, name: previous?.name ?? item.name,
      type: previous?.type ?? item.type, ra: data.ra, dec: data.dec,
      photos: [...(previous?.photos ?? []), survey],
    })
  }
  return [...known.values()]
}

export function expandCatalog(journey) {
  const [solar, constellations, sky] = journey
  return [solar,
    { ...constellations, objects: merge(constellations.objects, groups, figure).sort((a, b) => a.name.localeCompare(b.name, 'es')) },
    { ...sky, objects: merge(sky.objects, deep, field) },
  ]
}

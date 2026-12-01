import { Artwork } from '../models/artwork';

/** Datos simulados de obras hasta que la API real esté conectada. Solo los usan los servicios. */

const TOTAL_GENERATED = 48;

/** Id de cada autor (coincide con MOCK_ARTISTS). */
const AUTHOR_IDS: Record<string, number> = {
  'Dani Ávila': 1,
  'Lucía Moreno': 2,
  'Pablo Sánchez': 3,
  'Marta Iglesias': 4,
  'Elena Torres': 5,
  'Hugo Vega': 6,
};

const SAMPLES: Omit<Artwork, 'id' | 'authorId'>[] = [
  {
    title: 'Sol y nube',
    description:
      'Estudio de iluminación y atmósfera matutina en acuarela digital. Representa el despertar tranquilo de un valle cubierto de bruma donde los rayos solares atraviesan formaciones nubosas ligeras, generando contrastes suaves entre tonos dorados y violetas.',
    imageUrl: null,
    author: 'Dani Ávila',
    category: 'Escenarios',
    price: null,
    likes: 248,
  },
  {
    title: 'Gold Token Riftbound',
    description:
      'Ficha coleccionable e ilustración para juego de cartas táctico de fantasía. El diseño combina orfebrería arcana, runas talladas a mano y un acabado metálico dorado reflectante con detalles desgastados por la batalla.',
    imageUrl: null,
    author: 'Dani Ávila',
    category: 'Personajes',
    price: 35,
    likes: 3578,
  },
  {
    title: 'Blood Dancer',
    description:
      'Concept art de personaje guerrero inspirado en la danza carmesí del desierto oriental.\n\nEsta pieza profundiza en el movimiento cinético y las telas fluidas teñidas en tonos escarlata y granate profundo. El personaje empuña dos cimitarras curvadas que reflejan la luz crepuscular en pleno giro marcial.\n\nEl desarrollo tomó más de 40 horas de trabajo digital mediante técnicas combinadas de pintura por capas y simulación de texturas tradicionales. Se prestó especial atención a las sombras arrojadas, la textura de la seda rasgada y los detalles del ornamento en plata ennegrecida.\n\nUna exploración visual intensa sobre el equilibrio entre la letalidad marcial y la elegancia coreográfica.',
    imageUrl: null,
    author: 'Dani Ávila',
    category: 'Criaturas',
    price: null,
    likes: 2334,
  },
  {
    title: 'Ojos de luna',
    description:
      'Retrato de fantasía con paleta fría en tonos azules medianoche y plata. La mirada del personaje refleja las fases lunares en un rostro envuelto por velos estelares y constelaciones brillantes.',
    imageUrl: null,
    author: 'Lucía Moreno',
    category: 'Personajes',
    price: null,
    likes: 912,
  },
  {
    title: 'Tormenta en el mar',
    description:
      'Pintura digital de oleaje embravecido contra acantilados oscuros. La composición busca transmitir la fuerza imparable de la naturaleza marina mediante pinceladas enérgicas y contrastes lumínicos bajo un cielo cargado de relámpagos.',
    imageUrl: null,
    author: 'Pablo Sánchez',
    category: 'Escenarios',
    price: 60,
    likes: 1540,
  },
  {
    title: 'Guardianes del laboratorio',
    description:
      'Criaturas biomédicas sintéticas que patrullan un laboratorio subterráneo abandonado. Mezcla de anatomía biomecánica, bioluminiscencia verdosa y superficies de cristal translúcido.',
    imageUrl: null,
    author: 'Marta Iglesias',
    category: 'Criaturas',
    price: null,
    likes: 377,
  },
  {
    title: 'Cañón dorado',
    description:
      'Vista panorámica de un cañón desértico al atardecer, esculpido por siglos de erosión eólica. Tonos terracota, dorados y sombras violetas que destacan la escala monumental de la garganta rocosa.',
    imageUrl: null,
    author: 'Elena Torres',
    category: 'Escenarios',
    price: null,
    likes: 865,
  },
  {
    title: 'Dragón de ceniza',
    description:
      'Diseño de criatura colosal que habita en las faldas de un volcán durmiente. Sus escamas están formadas por basalto y obsidianas que emiten ascuas ardientes al desplegar sus alas de humo denso.',
    imageUrl: null,
    author: 'Hugo Vega',
    category: 'Criaturas',
    price: 120,
    likes: 4120,
  },
];
/** Obras destacadas del perfil de Dani Ávila (van al final de la lista, ids 49-54). */
const FEATURED: Omit<Artwork, 'id' | 'authorId'>[] = [
  { title: 'Huellas', description: 'Retrato intimista que explora la memoria y el paso del tiempo.', category: 'Retratos', author: 'Dani Ávila', imageUrl: null, price: null, likes: 142 },
  { title: 'Al bosque', description: 'Paisaje boscoso envuelto en una suave niebla matinal.', category: 'Escenarios', author: 'Dani Ávila', imageUrl: null, price: 45, likes: 380 },
  { title: 'Arquitectura del bosque', description: 'Concept art de cabañas orgánicas construidas entre raíces centenarias.', category: 'Diseño de personaje', author: 'Dani Ávila', imageUrl: null, price: null, likes: 215 },
  { title: 'Nuevos aires', description: 'Estudio de personaje en movimiento con trajes de viento.', category: 'Diseño de personaje', author: 'Dani Ávila', imageUrl: null, price: 60, likes: 512 },
  { title: 'Dark Alleyway #2', description: 'Escena nocturna cyberpunk con reflejos de lluvia en el asfalto.', category: 'Diseño de personaje', author: 'Dani Ávila', imageUrl: null, price: null, likes: 98 },
  { title: 'Glub Glub', description: 'Criatura marina abisal con bioluminiscencia juguetona.', category: 'Criaturas', author: 'Dani Ávila', imageUrl: null, price: 25, likes: 320 },
];

/** Devuelve una copia nueva de la "base de datos" simulada de obras. */
export function buildMockArtworks(): Artwork[] {
  const generated = Array.from({ length: TOTAL_GENERATED }, (_, n): Artwork => {
    const sample = SAMPLES[n % SAMPLES.length];
    return { ...sample, id: n + 1, authorId: AUTHOR_IDS[sample.author], likes: sample.likes + n };
  });
  const featured = FEATURED.map(
    (item, n): Artwork => ({ ...item, id: TOTAL_GENERATED + n + 1, authorId: AUTHOR_IDS[item.author] }),
  );
  return [...generated, ...featured];
}

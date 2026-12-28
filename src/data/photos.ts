export type PhotoCategory = 'Aventuras' | 'Momentos Graciosos' | 'Amorcitos' | 'Prohibidos';

export type AlbumSection = 'Inicio' | PhotoCategory;

export type FrameStyleMode = 'blanco' | 'instantanea' | 'galeria';

export type MatDisposition = 'polaroid' | 'classic' | 'editorial' | 'panoramic';

export type MediaType = 'image' | 'video';

export interface CollagePhotoItem {
  id: string;
  img: string;
  full: string;
  mediaType: MediaType;
  width: number;
  height: number;
  title: string;
  subtitle: string;
  tag: string;
  polaroidNote: string;
  capturedDate?: string;
  category: PhotoCategory;
  matDisposition: MatDisposition;
  sourceTitle?: string;
}

const LOVE_WORDS = [
  'Amor',
  'Cariño',
  'Ternura',
  'Pasión',
  'Encanto',
  'Dulzura',
  'Destino',
  'Magia',
  'Latido',
  'Abrigo',
  'Deseo',
  'Calma',
  'Alma',
  'Beso',
  'Mirada',
  'Sonrisa',
  'Abrazo',
  'Promesa',
  'Ilusión',
  'Eterno',
  'Cielo',
  'Sueño',
  'Fuego',
  'Paz',
  'Luz',
  'Vida',
  'Siempre',
  'Juntos',
  'Tesoro',
  'Refugio',
  'Adorar',
  'Mimo'
];

const MONTHS_ES: Record<string, string> = {
  enero: '01',
  febrero: '02',
  marzo: '03',
  abril: '04',
  mayo: '05',
  junio: '06',
  julio: '07',
  agosto: '08',
  septiembre: '09',
  octubre: '10',
  noviembre: '11',
  diciembre: '12'
};

const FALLBACK_DESCRIPTIONS = [
  'Cada instante a tu lado se queda guardado en el corazón',
  'Tu compañía convierte cualquier día en un recuerdo bonito',
  'Mirarte sigue siendo mi forma favorita de estar en casa',
  'Este momento existe porque lo vivimos juntos',
  'Lo nuestro se siente suave, sincero y lleno de luz'
];

export function loveWordForIndex(index: number): string {
  return LOVE_WORDS[index % LOVE_WORDS.length];
}

export function fillLoveDescription(subtitle: string, note: string, index: number): string {
  const cleanSubtitle = subtitle.trim();
  if (cleanSubtitle) return cleanSubtitle;
  const cleanNote = note.replace(/♡/g, '').trim();
  if (cleanNote) return cleanNote;
  return FALLBACK_DESCRIPTIONS[index % FALLBACK_DESCRIPTIONS.length];
}

export function formatCapturedDate(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  const numeric = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (numeric) {
    return `${numeric[1].padStart(2, '0')}/${numeric[2].padStart(2, '0')}/${numeric[3]}`;
  }
  const spanish = trimmed.match(/^(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})$/i);
  if (spanish) {
    const month = MONTHS_ES[spanish[2].toLowerCase()];
    if (month) return `${spanish[1].padStart(2, '0')}/${month}/${spanish[3]}`;
  }
  const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return trimmed;
}

export function isHorizonTogetherPhoto(item: Pick<CollagePhotoItem, 'title' | 'subtitle' | 'sourceTitle'>): boolean {
  const title = `${item.sourceTitle || ''} ${item.title}`.toLowerCase();
  return title.includes('horizonte juntos') || item.subtitle === 'No importa el lugar cuando la compañía eres tú';
}

export const TAGS: {
  id: PhotoCategory;
  label: string;
  emoji?: string;
  isProhibidos?: boolean;
}[] = [
  { id: 'Aventuras', label: 'Aventuras', emoji: '🏔️' },
  { id: 'Momentos Graciosos', label: 'Momentos Graciosos', emoji: '😂' },
  { id: 'Amorcitos', label: 'Amorcitos', emoji: '💕' },
  { id: 'Prohibidos', label: 'Prohibidos', isProhibidos: true }
];

export const NAV_CATEGORIES: Array<Omit<typeof TAGS[number], 'id'> & { id: AlbumSection }> = [
  { id: 'Inicio', label: 'Inicio', emoji: '♡' },
  ...TAGS
];

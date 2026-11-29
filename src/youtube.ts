import { LANG_QUERY, LANG_TAG } from './catalog';
import type { Lang, VideoHit } from './types';

export const STARTERS: VideoHit[] = [
  { id: 'Cp4fnp6oA_c', title: 'Balanced fertiliser', channel: 'Hindi' },
  { id: 'h75guXNbN5w', title: 'Soil health', channel: 'Hindi' },
  { id: 'JX12y1drhhk', title: 'Crop rotation', channel: 'Hindi' },
  { id: 'DK7e-k3dAwM', title: 'Paddy nursery', channel: 'Telugu' },
  { id: 'sUWFyCZK7Io', title: 'Okra care', channel: 'Hindi' },
];

export function watchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export async function searchVideos(key: string, query: string, lang: Lang): Promise<VideoHit[]> {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('maxResults', '6');
  url.searchParams.set('safeSearch', 'strict');
  url.searchParams.set('relevanceLanguage', LANG_TAG[lang].slice(0, 2));
  url.searchParams.set('q', `${query} ${LANG_QUERY[lang]}`);
  url.searchParams.set('key', key.trim());
  const res = await fetch(url);
  if (!res.ok) throw new Error('key');
  const data = (await res.json()) as {
    items?: { id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string } }[];
  };
  return (data.items || [])
    .map((item) => ({
      id: item.id?.videoId || '',
      title: item.snippet?.title || '',
      channel: item.snippet?.channelTitle || '',
    }))
    .filter((item) => item.id && item.title);
}

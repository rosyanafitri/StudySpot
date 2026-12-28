import { supabase } from './supabase';

export type PlaceCategory = 'cafe' | 'library' | 'coworking';

export interface PlaceInput {
  name: string;
  address: string;
  lat: number;
  lon: number;
  category: PlaceCategory;
  wifi: string | null;
  power_outlets: string | null;
  has_ac: boolean | null;
  description: string | null;
}

export interface RecommendedPlace extends PlaceInput {
  id: string;
}

export async function getRecommendedPlaces(): Promise<RecommendedPlace[]> {
  const { data, error } = await supabase
    .from('recommended_places')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as RecommendedPlace[];
}

// Tambah tempat baru, atau ubah kalau "id" diisi. Hanya berhasil untuk creator.
export async function saveRecommendedPlace(input: PlaceInput, id?: string) {
  const table = supabase.from('recommended_places');
  const query = id ? table.update(input).eq('id', id) : table.insert(input);
  const { data, error } = await query.select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Data tidak tersimpan. Pastikan akunmu creator.');
}

export async function deleteRecommendedPlace(id: string) {
  const { data, error } = await supabase
    .from('recommended_places')
    .delete()
    .eq('id', id)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Data tidak terhapus. Pastikan akunmu creator.');
}
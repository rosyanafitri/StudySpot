import { supabase } from './supabase';

export interface FeedbackItem {
  id: string;
  user_id: string;
  user_name: string | null;
  message: string;
  created_at: string;
}

// Aturan database yang menentukan: user melihat miliknya, creator melihat semua
export async function getFeedbackList(): Promise<FeedbackItem[]> {
  const { data, error } = await supabase
    .from('feedbacks')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as FeedbackItem[];
}

export async function sendFeedback(message: string, userName: string) {
  const { error } = await supabase.from('feedbacks').insert({ message, user_name: userName });
  if (error) throw error;
}

export async function deleteFeedback(id: string) {
  const { data, error } = await supabase.from('feedbacks').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Feedback tidak terhapus.');
}
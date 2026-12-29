import type { DataService } from "./dataService";
import { LocalDataService } from "./localDataService";
import { SupabaseDataService } from "./supabaseDataService";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

export const isDemoMode = !supabaseUrl || !supabaseAnonKey;

export const dataService: DataService = isDemoMode
  ? new LocalDataService()
  : new SupabaseDataService(supabaseUrl, supabaseAnonKey);

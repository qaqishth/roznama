// The online site: accounts and data live in Supabase, and the database itself keeps every account apart.
import { OnlineStore } from './online.js?v=c0e6c41904';
import { URL, KEY } from './config.js?v=c0e6c41904';
export const store = new OnlineStore(window.supabase.createClient(URL, KEY, { auth: { storageKey: 'roznama-session', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }));
export const finish = () => { store.open(); };

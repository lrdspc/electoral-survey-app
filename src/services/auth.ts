import { TypedSupabaseClient } from '../types/supabase';

// Auth service for Supabase authentication
export class AuthService {
  private supabase: TypedSupabaseClient;
  
  constructor(supabase: TypedSupabaseClient) {
    this.supabase = supabase;
  }
  
  // Sign in with email and password
  async signIn(email: string, password: string) {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) throw error;
    return data;
  }
  
  // Sign up new user
  async signUp(email: string, password: string, name: string) {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name
        }
      }
    });
    
    if (error) throw error;
    return data;
  }
  
  // Sign out
  async signOut() {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
  }
  
  // Get current user
  async getCurrentUser() {
    const { data: { user } } = await this.supabase.auth.getUser();
    return user;
  }
  
  // Get user role from metadata
  getUserRole(user: any) {
    return user?.user_metadata?.role || 'interviewer';
  }
}

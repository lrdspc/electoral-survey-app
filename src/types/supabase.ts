import { SupabaseClient } from '@supabase/supabase-js';

// Types based on DATABASE_SCHEMA.sql

export interface Survey {
  id: string;
  title: string;
  description: string | null;
  city: string | null;
  neighborhoods: Record<string, unknown> | null;
  sample_size: number | null;
  deadline: string | null;
  created_at: string;
  status: 'draft' | 'active' | 'paused' | 'completed';
}

export interface Question {
  id: string;
  survey_id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'open_ended' | 'scale';
  options: Record<string, unknown> | null;
  required: boolean;
  order: number | null;
  created_at: string;
}

export interface Interviewer {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  assigned_surveys: Record<string, unknown> | null;
  created_at: string;
}

export interface Response {
  id: string;
  survey_id: string;
  interviewer_id: string;
  answers: Record<string, unknown>;
  location: string | null; // GeoJSON or WKT format
  submitted_at: string;
  synced: boolean;
}

export interface Location {
  id: string;
  survey_id: string;
  area: string; // GeoJSON or WKT format
  priority: number;
}

export interface Message {
  id: string;
  from_user_id: string;
  to_user_id: string;
  survey_id: string | null;
  content: string;
  sent_at: string;
  read: boolean;
}

// Supabase client with typed tables
export type TypedSupabaseClient = SupabaseClient<{
  surveys: Survey;
  questions: Question;
  interviewers: Interviewer;
  responses: Response;
  locations: Location;
  messages: Message;
}>;

import Dexie, { type EntityTable } from 'dexie';
import type { Response } from '../types/supabase';

// Offline database for survey responses
export class SurveyDatabase extends Dexie {
  responses!: EntityTable<Response, 'id'>;
  
  constructor() {
    super('SurveyDatabase');
    this.version(1).stores({
      responses: 'id, survey_id, interviewer_id, submitted_at, synced'
    });
  }
}

export const db = new SurveyDatabase();

// Queue for background sync
export class SyncQueue extends Dexie {
  queue!: EntityTable<{
    id: string;
    operation: 'create' | 'update' | 'delete';
    tableName: string;
    data: any;
    timestamp: number;
  }, 'id'>;
  
  constructor() {
    super('SyncQueue');
    this.version(1).stores({
      queue: 'id, timestamp, operation'
    });
  }
}

export const syncQueue = new SyncQueue();

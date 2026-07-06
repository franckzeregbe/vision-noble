import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { db } from './sqlite-service';
import { v4 as uuidv4 } from 'uuid';

interface SyncConfig {
  supabaseUrl: string;
  supabaseKey: string;
  batchSize: number;
  maxRetries: number;
  retryDelay: number;
}

class SupabaseService {
  private client: SupabaseClient | null = null;
  private config: SyncConfig;
  private isOnline = navigator.onLine;

  constructor(config: SyncConfig) {
    this.config = config;
    this.setupNetworkListeners();
  }

  private setupNetworkListeners(): void {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.processSyncQueue();
    });
    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
  }

  initialize(): void {
    this.client = createClient(this.config.supabaseUrl, this.config.supabaseKey, {
      realtime: { enabled: false }
    });
  }

  private async processSyncQueue(): Promise<void> {
    if (!this.client || !this.isOnline) return;

    const pendingItems = await db.execute<{
      id: string;
      table_name: string;
      record_id: string;
      operation: string;
      payload: string;
    }>(`
      SELECT * FROM sync_queue 
      WHERE status = 'pending' 
      ORDER BY created_at ASC 
      LIMIT ?
    `, [this.config.batchSize]);

    for (const item of pendingItems) {
      await this.processSyncItem(item);
    }
  }

  private async processSyncItem(item: {
    id: string;
    table_name: string;
    record_id: string;
    operation: string;
    payload: string;
  }): Promise<void> {
    if (!this.client) return;

    try {
      await db.run(
        `UPDATE sync_queue SET status = 'syncing', attempts = attempts + 1 WHERE id = ?`,
        [item.id]
      );

      const payload = JSON.parse(item.payload);
      let error: any = null;

      switch (item.table_name) {
        case 'goals':
          if (item.operation === 'insert' || item.operation === 'update') {
            const { error: e } = await this.client.from('goals').upsert(payload);
            error = e;
          } else if (item.operation === 'delete') {
            const { error: e } = await this.client.from('goals').delete().eq('id', item.record_id);
            error = e;
          }
          break;

        case 'tasks':
          if (item.operation === 'insert' || item.operation === 'update') {
            const { error: e } = await this.client.from('tasks').upsert(payload);
            error = e;
          } else if (item.operation === 'delete') {
            const { error: e } = await this.client.from('tasks').delete().eq('id', item.record_id);
            error = e;
          }
          break;

        case 'habits':
          if (item.operation === 'insert' || item.operation === 'update') {
            const { error: e } = await this.client.from('habits').upsert(payload);
            error = e;
          } else if (item.operation === 'delete') {
            const { error: e } = await this.client.from('habits').delete().eq('id', item.record_id);
            error = e;
          }
          break;

        case 'habit_logs':
          if (item.operation === 'insert' || item.operation === 'update') {
            const { error: e } = await this.client.from('habit_logs').upsert(payload);
            error = e;
          } else if (item.operation === 'delete') {
            const { error: e } = await this.client.from('habit_logs').delete().eq('id', item.record_id);
            error = e;
          }
          break;

        case 'achievements':
          if (item.operation === 'insert' || item.operation === 'update') {
            const { error: e } = await this.client.from('achievements').upsert(payload);
            error = e;
          } else if (item.operation === 'delete') {
            const { error: e } = await this.client.from('achievements').delete().eq('id', item.record_id);
            error = e;
          }
          break;

        case 'journals':
          if (item.operation === 'insert' || item.operation === 'update') {
            const { error: e } = await this.client.from('journals').upsert(payload);
            error = e;
          } else if (item.operation === 'delete') {
            const { error: e } = await this.client.from('journals').delete().eq('id', item.record_id);
            error = e;
          }
          break;
      }

      if (error) throw error;

      await db.run(
        `UPDATE sync_queue SET status = 'completed', updated_at = ? WHERE id = ?`,
        [new Date().toISOString(), item.id]
      );
    } catch (error: any) {
      const attempts = await db.execute<{ attempts: number }>(
        `SELECT attempts FROM sync_queue WHERE id = ?`,
        [item.id]
      );

      if (attempts.length > 0 && attempts[0].attempts >= this.config.maxRetries) {
        await db.run(
          `UPDATE sync_queue SET status = 'failed', last_error = ?, updated_at = ? WHERE id = ?`,
          [error.message, new Date().toISOString(), item.id]
        );
      } else {
        await db.run(
          `UPDATE sync_queue SET status = 'pending', last_error = ?, updated_at = ? WHERE id = ?`,
          [error.message, new Date().toISOString(), item.id]
        );
      }
    }
  }

  async queueForSync(
    tableName: string,
    recordId: string,
    operation: 'insert' | 'update' | 'delete',
    payload: any
  ): Promise<void> {
    const syncId = uuidv4();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO sync_queue (id, table_name, record_id, operation, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [syncId, tableName, recordId, operation, JSON.stringify(payload), now, now]
    );

    if (this.isOnline) {
      setTimeout(() => this.processSyncQueue(), 100);
    }
  }

  async fetchRemoteChanges(tableName: string, lastSync: string): Promise<any[]> {
    if (!this.client) throw new Error('Supabase client not initialized');

    const { data, error } = await this.client
      .from(tableName)
      .select('*')
      .gte('updated_at', lastSync)
      .order('updated_at', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  async syncFromRemote(tableName: string, records: any[]): Promise<void> {
    if (!records.length) return;

    for (const record of records) {
      const cols = Object.keys(record).filter(k => k !== 'id').join(', ');
      const placeholders = Object.keys(record).map(() => '?').join(', ');
      const values = Object.values(record);

      const existing = await db.execute(
        `SELECT id FROM ${tableName} WHERE id = ?`,
        [record.id]
      );

      if (existing.length > 0) {
        const setClause = Object.keys(record)
          .filter(k => k !== 'id')
          .map(k => `${k} = ?`)
          .join(', ');
        await db.run(
          `UPDATE ${tableName} SET ${setClause}, updated_at = ? WHERE id = ?`,
          [...values.filter((_: any, i: number) => i > 0), new Date().toISOString(), record.id]
        );
      } else {
        await db.run(
          `INSERT INTO ${tableName} (${Object.keys(record).join(', ')}, updated_at) VALUES (${placeholders}, ?)`,
          [...values, new Date().toISOString()]
        );
      }
    }
  }

  async fullSync(): Promise<void> {
    if (!this.client) throw new Error('Supabase client not initialized');

    const lastSync = localStorage.getItem('last_sync') || new Date(0).toISOString();
    const tables = ['goals', 'tasks', 'habits', 'habit_logs', 'achievements', 'journals'];

    for (const table of tables) {
      const remoteChanges = await this.fetchRemoteChanges(table, lastSync);
      await this.syncFromRemote(table, remoteChanges);
    }

    localStorage.setItem('last_sync', new Date().toISOString());
  }

  async uploadPhoto(filePath: string, tableName: string, recordId: string): Promise<void> {
    if (!this.client) throw new Error('Supabase client not initialized');

    if (window.FileSystem && window.FileSystem.readFile) {
      const file = await FileSystem.readFile({ path: filePath, directory: 'documents' });
      const { error } = await this.client.storage
        .from('photos')
        .upload(`${tableName}/${recordId}/${filePath.split('/').pop()}`, file);

      if (error) throw error;

      const { data } = await this.client.storage
        .from('photos')
        .getPublicUrl(`${tableName}/${recordId}/${filePath.split('/').pop()}`);

      await db.run(
        `UPDATE ${tableName} SET photo_url = ? WHERE id = ?`,
        [data.publicUrl, recordId]
      );
    }
  }

  getClient(): SupabaseClient | null {
    return this.client;
  }

  destroy(): void {
    this.client = null;
  }
}

let supabaseService: SupabaseService | null = null;

export function initializeSupabase(config: SyncConfig): SupabaseService {
  supabaseService = new SupabaseService(config);
  supabaseService.initialize();
  return supabaseService;
}

export function getSupabase(): SupabaseService | null {
  return supabaseService;
}
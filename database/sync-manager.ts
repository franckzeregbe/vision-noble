import { getSupabase, initializeSupabase } from './supabase-client';
import { db } from './sqlite-service';

export class SyncManager {
  private autoSyncInterval: number | null = null;
  private isSyncing = false;

  async startAutoSync(intervalMs: number = 30000): Promise<void> {
    this.stopAutoSync();
    this.autoSyncInterval = window.setInterval(async () => {
      if (!this.isSyncing && navigator.onLine) {
        await this.syncAll();
      }
    }, intervalMs);
  }

  stopAutoSync(): void {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
    }
  }

  async syncAll(): Promise<{ success: number; failed: number }> {
    if (this.isSyncing) return { success: 0, failed: 0 };
    this.isSyncing = true;

    const supabase = getSupabase();
    if (!supabase) {
      this.isSyncing = false;
      return { success: 0, failed: 0 };
    }

    let success = 0;
    let failed = 0;

    try {
      const pendingItems = await db.execute<{
        id: string;
        table_name: string;
        record_id: string;
        operation: string;
        payload: string;
        attempts: number;
      }>(`
        SELECT * FROM sync_queue 
        WHERE status = 'pending' 
        ORDER BY created_at ASC 
        LIMIT 100
      `);

      for (const item of pendingItems) {
        try {
          await db.run(
            `UPDATE sync_queue SET status = 'syncing', attempts = attempts + 1, updated_at = ? WHERE id = ?`,
            [new Date().toISOString(), item.id]
          );

          const payload = JSON.parse(item.payload);

          switch (item.table_name) {
            case 'users':
              await this.syncUserRecord(item, payload);
              break;
            case 'goals':
              await this.syncGoalRecord(item, payload);
              break;
            case 'tasks':
              await this.syncTaskRecord(item, payload);
              break;
            case 'habits':
              await this.syncHabitRecord(item, payload);
              break;
            case 'habit_logs':
              await this.syncHabitLogRecord(item, payload);
              break;
            case 'achievements':
              await this.syncAchievementRecord(item, payload);
              break;
            case 'journals':
              await this.syncJournalRecord(item, payload);
              break;
          }

          await db.run(
            `UPDATE sync_queue SET status = 'completed', updated_at = ? WHERE id = ?`,
            [new Date().toISOString(), item.id]
          );
          success++;
        } catch (error: any) {
          await db.run(
            `UPDATE sync_queue SET status = 'pending', last_error = ?, updated_at = ? WHERE id = ?`,
            [error.message, new Date().toISOString(), item.id]
          );
          failed++;
        }
      }

      const lastSync = localStorage.getItem('last_sync') || new Date(0).toISOString();
      localStorage.setItem('last_sync', new Date().toISOString());
    } finally {
      this.isSyncing = false;
    }

    return { success, failed };
  }

  private async syncUserRecord(item: { operation: string; record_id: string }, payload: any): Promise<void> {
    const client = getSupabase()?.getClient();
    if (!client) throw new Error('Supabase client not initialized');

    if (item.operation === 'insert' || item.operation === 'update') {
      const { error } = await client.from('users').upsert(payload);
      if (error) throw error;
    } else if (item.operation === 'delete') {
      const { error } = await client.from('users').delete().eq('id', item.record_id);
      if (error) throw error;
    }
  }

  private async syncGoalRecord(item: { operation: string; record_id: string }, payload: any): Promise<void> {
    const client = getSupabase()?.getClient();
    if (!client) throw new Error('Supabase client not initialized');

    if (item.operation === 'insert' || item.operation === 'update') {
      const { error } = await client.from('goals').upsert(payload);
      if (error) throw error;
    } else if (item.operation === 'delete') {
      const { error } = await client.from('goals').delete().eq('id', item.record_id);
      if (error) throw error;
    }
  }

  private async syncTaskRecord(item: { operation: string; record_id: string }, payload: any): Promise<void> {
    const client = getSupabase()?.getClient();
    if (!client) throw new Error('Supabase client not initialized');

    if (item.operation === 'insert' || item.operation === 'update') {
      const { error } = await client.from('tasks').upsert(payload);
      if (error) throw error;
    } else if (item.operation === 'delete') {
      const { error } = await client.from('tasks').delete().eq('id', item.record_id);
      if (error) throw error;
    }
  }

  private async syncHabitRecord(item: { operation: string; record_id: string }, payload: any): Promise<void> {
    const client = getSupabase()?.getClient();
    if (!client) throw new Error('Supabase client not initialized');

    if (item.operation === 'insert' || item.operation === 'update') {
      const { error } = await client.from('habits').upsert(payload);
      if (error) throw error;
    } else if (item.operation === 'delete') {
      const { error } = await client.from('habits').delete().eq('id', item.record_id);
      if (error) throw error;
    }
  }

  private async syncHabitLogRecord(item: { operation: string; record_id: string }, payload: any): Promise<void> {
    const client = getSupabase()?.getClient();
    if (!client) throw new Error('Supabase client not initialized');

    if (item.operation === 'insert' || item.operation === 'update') {
      const { error } = await client.from('habit_logs').upsert(payload);
      if (error) throw error;
    } else if (item.operation === 'delete') {
      const { error } = await client.from('habit_logs').delete().eq('id', item.record_id);
      if (error) throw error;
    }
  }

  private async syncAchievementRecord(item: { operation: string; record_id: string }, payload: any): Promise<void> {
    const client = getSupabase()?.getClient();
    if (!client) throw new Error('Supabase client not initialized');

    if (item.operation === 'insert' || item.operation === 'update') {
      const { error } = await client.from('achievements').upsert(payload);
      if (error) throw error;
    } else if (item.operation === 'delete') {
      const { error } = await client.from('achievements').delete().eq('id', item.record_id);
      if (error) throw error;
    }
  }

  private async syncJournalRecord(item: { operation: string; record_id: string }, payload: any): Promise<void> {
    const client = getSupabase()?.getClient();
    if (!client) throw new Error('Supabase client not initialized');

    if (item.operation === 'insert' || item.operation === 'update') {
      const { error } = await client.from('journals').upsert(payload);
      if (error) throw error;
    } else if (item.operation === 'delete') {
      const { error } = await client.from('journals').delete().eq('id', item.record_id);
      if (error) throw error;
    }
  }

  async cleanupFailedSync(queueLimit: number = 100): Promise<void> {
    const failedItems = await db.execute<{ id: string; attempts: number }>(
      'SELECT id, attempts FROM sync_queue WHERE status = ?',
      ['failed']
    );

    for (const item of failedItems) {
      if (item.attempts >= 5) {
        await db.run('DELETE FROM sync_queue WHERE id = ?', [item.id]);
      } else {
        await db.run(
          'UPDATE sync_queue SET status = ?, updated_at = ? WHERE id = ?',
          ['pending', new Date().toISOString(), item.id]
        );
      }
    }
  }

  getQueueStatus(): Promise<{ pending: number; syncing: number; failed: number }> {
    return db.execute<{ status: string; count: number }>(`
      SELECT status, COUNT(*) as count FROM sync_queue GROUP BY status
    `).then((results) => {
      const status: Record<string, number> = {};
      results.forEach(r => status[r.status] = r.count);
      return {
        pending: status.pending || 0,
        syncing: status.syncing || 0,
        failed: status.failed || 0
      };
    });
  }
}

export const syncManager = new SyncManager();
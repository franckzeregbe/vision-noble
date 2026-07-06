import { db } from './sqlite-service';
import { v4 as uuidv4 } from 'uuid';
import type { LocalStorageData } from './types';

class MigrationService {
  async migrateAll(): Promise<{ success: boolean; processed: number; errors: number }> {
    try {
      await db.initialize();

      const flag = localStorage.getItem('vision_noble_migrated');
      if (flag === 'true') {
        console.log('Migration already completed');
        return { success: true, processed: 0, errors: 0 };
      }

      let processed = 0;
      let errors = 0;

      const projectId = this.getCurrentProjectId();
      if (!projectId) {
        console.log('No active project found');
        return { success: false, processed: 0, errors: 1 };
      }

      const data = this.getAppData(projectId);
      if (!data) {
        console.log('No data found for project');
        return { success: false, processed: 0, errors: 1 };
      }

      processed += await this.migrateProject(projectId, data);
      processed += await this.migrateSites(projectId, data);
      processed += await this.migrateMembers(projectId, data);
      processed += await this.migrateReports(projectId, data);
      processed += await this.migrateTransactions(projectId, data);
      processed += await this.migratePartners(projectId, data);
      processed += await this.migrateLogistics(projectId, data);
      processed += await this.migrateMaterials(projectId, data);
      processed += await this.migrateDevis(projectId, data);

      localStorage.setItem('vision_noble_migrated', 'true');
      localStorage.setItem('vision_noble_migration_date', new Date().toISOString());

      console.log(`Migration complete: ${processed} records`);
      return { success: true, processed, errors };
    } catch (e: any) {
      console.error('Migration failed:', e);
      return { success: false, processed: 0, errors: 1 };
    }
  }

  private getCurrentProjectId(): string | null {
    const cur = localStorage.getItem('vision_noble_current_proj');
    return cur || null;
  }

  private getAppData(projectId: string): LocalStorageData | null {
    try {
      const key = 'vision_noble_data_' + projectId;
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  private async migrateProject(projectId: string, data: LocalStorageData): Promise<number> {
    const now = new Date().toISOString();
    const p = data.project;
    await db.run(
      `INSERT OR REPLACE INTO projects (id, name, owner, total_latrines, months, monthly_target, start_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [projectId, p.name, '', p.totalLatrines, p.months, p.monthlyTarget, p.startDate, now, now]
    );
    return 1;
  }

  private async migrateSites(projectId: string, data: LocalStorageData): Promise<number> {
    let count = 0;
    for (const site of data.sites || []) {
      const now = new Date().toISOString();
      const id = site.id || uuidv4();
      const latrines = site.latrines || [];

      await db.run(
        `INSERT OR REPLACE INTO sites (id, project_id, name, latrine_count, manager, address, notes, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, projectId, site.name, site.count || 1, site.manager || '',
         site.address || '', site.notes || '', 'planifie', site.createdAt || now, now]
      );

      for (const latrine of latrines) {
        await db.run(
          `INSERT OR REPLACE INTO latrines (id, site_id, number, status, end_date, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [latrine.id || uuidv4(), id, latrine.number || '', latrine.status || 'planifie',
           latrine.endDate || null, latrine.notes || '', latrine.createdAt || now, now]
        );
        count++;
      }
      count++;
    }
    return count;
  }

  private async migrateMembers(projectId: string, data: LocalStorageData): Promise<number> {
    let count = 0;
    for (const member of data.members || []) {
      const now = new Date().toISOString();
      await db.run(
        `INSERT OR REPLACE INTO members (id, project_id, name, role, phone, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [member.id || uuidv4(), projectId, member.name, member.role || '',
         member.phone || '', member.notes || '', member.createdAt || now, now]
      );
      count++;
    }
    return count;
  }

  private async migrateReports(projectId: string, data: LocalStorageData): Promise<number> {
    let count = 0;
    for (const r of data.reports || []) {
      const now = new Date().toISOString();
      await db.run(
        `INSERT OR REPLACE INTO reports (id, project_id, site_id, date, weather,
          latrines_completed, latrines_in_progress, team_present,
          workforce_masons, workforce_carpenters, workforce_plumbers,
          workforce_laborers, workforce_other, materials_delivered, materials_used,
          tasks, issues, inspections, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [r.id || uuidv4(), projectId, r.site || null, r.date || now, r.weather || '',
         r.completed || 0, r.inprogress || 0, r.team || '',
         r.workforce?.masons || 0, r.workforce?.carpenters || 0,
         r.workforce?.plumbers || 0, r.workforce?.laborers || 0,
         r.workforce?.other || 0, r.materialsDelivered || '',
         r.materialsUsed || '', r.tasks || '', r.issues || '',
         r.inspections || '', r.notes || '', r.createdAt || now, now]
      );
      count++;
    }
    return count;
  }

  private async migrateTransactions(projectId: string, data: LocalStorageData): Promise<number> {
    let count = 0;
    const entries = data.finances?.entries || [];
    for (const tx of entries) {
      const now = new Date().toISOString();
      await db.run(
        `INSERT OR REPLACE INTO transactions (id, project_id, type, category, amount, description, date, site, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [tx.id || uuidv4(), projectId, tx.type || 'expense', tx.category || '',
         tx.amount || 0, tx.desc || '', tx.date || now, tx.site || '',
         tx.notes || '', tx.createdAt || now, now]
      );
      count++;
    }
    return count;
  }

  private async migratePartners(projectId: string, data: LocalStorageData): Promise<number> {
    let count = 0;
    for (const p of data.partners || []) {
      const now = new Date().toISOString();
      await db.run(
        `INSERT OR REPLACE INTO partners (id, project_id, name, contact, latrines_financed,
          price_per_unit, advance_pct, advance_received, sites, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.id || uuidv4(), projectId, p.name, p.contact || '', p.latrines || 1,
         p.pricePerUnit || 0, p.advancePct || 0, p.advanceReceived || 0,
         p.sites || '', p.notes || '', p.createdAt || now, now]
      );
      count++;
    }
    return count;
  }

  private async migrateLogistics(projectId: string, data: LocalStorageData): Promise<number> {
    let count = 0;
    for (const l of data.logistics || []) {
      const now = new Date().toISOString();
      await db.run(
        `INSERT OR REPLACE INTO logistics (id, project_id, fournisseur, site_id, materiel,
          quantite, unite, date_depart, date_reception_tpe, date_reception_finale,
          quantite_recue, statut, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [l.id || uuidv4(), projectId, l.fournisseur || '', l.site || null,
         l.materiel || '', l.quantite || 1, l.unite || '', l.dateDepart || null,
         l.dateReceptionTpe || null, l.dateReceptionFinale || null,
         l.quantiteRecue || null, l.statut || 'planifie', l.notes || '',
         l.createdAt || now, now]
      );
      count++;
    }
    return count;
  }

  private async migrateMaterials(projectId: string, data: LocalStorageData): Promise<number> {
    const items = data.materialsPerLatrine || [];
    for (let i = 0; i < items.length; i++) {
      const m = items[i];
      await db.run(
        `INSERT INTO materials_per_latrine (id, project_id, name, unit, qty, category, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), projectId, m.name, m.unit || '', m.qty || 0, m.category || '', i]
      );
    }
    return items.length;
  }

  private async migrateDevis(projectId: string, data: LocalStorageData): Promise<number> {
    const devis = data.devisPerLatrine;
    if (!devis?.depenses) return 0;
    let count = 0;
    for (const cat of devis.depenses) {
      for (const item of cat.items || []) {
        await db.run(
          `INSERT INTO devis_items (id, project_id, category, name, unit, qty, price, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [uuidv4(), projectId, cat.category, item.name, item.unit || '',
           item.qty || 0, item.price || 0, count]
        );
        count++;
      }
    }
    return count;
  }

  resetMigrationFlag(): void {
    localStorage.removeItem('vision_noble_migrated');
    localStorage.removeItem('vision_noble_migration_date');
  }

  getMigrationStatus(): { completed: boolean; date: string | null } {
    return {
      completed: localStorage.getItem('vision_noble_migrated') === 'true',
      date: localStorage.getItem('vision_noble_migration_date')
    };
  }
}

export const migration = new MigrationService();

declare global {
  interface Window {
    sqlitePlugin: any;
    FileSystem: {
      writeFile: (options: { path: string; data: Blob; directory: string }) => Promise<void>;
      readFile: (options: { path: string; directory: string }) => Promise<any>;
    };
    resolveLocalFileSystemURL: (path: string, success: Function, error: Function) => void;
  }
}

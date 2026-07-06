import { db } from './sqlite-service';
import { getSupabase } from './supabase-client';
import { v4 as uuidv4 } from 'uuid';
import type {
  Project, Site, Latrine, Member, Report,
  Transaction, Partner, Logistics, Material, DevisItem
} from './types';

class BaseRepo {
  protected async syncCreate(table: string, id: string, payload: any): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.queueForSync(table, id, 'insert', payload);
    }
  }

  protected async syncUpdate(table: string, id: string, payload: any): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.queueForSync(table, id, 'update', { ...payload, id });
    }
  }

  protected async syncDelete(table: string, id: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.queueForSync(table, id, 'delete', {});
    }
  }
}

// ── Projects ──
export class ProjectRepository extends BaseRepo {
  async create(data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Project = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO projects (id, name, owner, total_latrines, months, monthly_target, start_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.name, record.owner || '', record.totalLatrines, record.months,
       record.monthlyTarget, record.startDate || null, record.createdAt, record.updatedAt]
    );
    await this.syncCreate('projects', id, record);
    return record;
  }

  async getAll(): Promise<Project[]> {
    const rows = await db.execute<any>('SELECT * FROM projects ORDER BY created_at DESC');
    return rows.map(this.mapRow);
  }

  async getById(id: string): Promise<Project | null> {
    const rows = await db.execute<any>('SELECT * FROM projects WHERE id = ?', [id]);
    return rows.length ? this.mapRow(rows[0]) : null;
  }

  async update(id: string, data: Partial<Project>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE projects SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('projects', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM projects WHERE id = ?', [id]);
    await this.syncDelete('projects', id);
  }

  private mapRow(r: any): Project {
    return {
      id: r.id, name: r.name, owner: r.owner, totalLatrines: r.total_latrines,
      months: r.months, monthlyTarget: r.monthly_target, startDate: r.start_date,
      createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Sites ──
export class SiteRepository extends BaseRepo {
  async create(data: Omit<Site, 'id' | 'createdAt' | 'updatedAt'>): Promise<Site> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Site = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO sites (id, project_id, name, latrine_count, manager, address, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.name, record.latrineCount, record.manager || '',
       record.address || '', record.notes || '', record.status || 'planifie', record.createdAt, record.updatedAt]
    );
    await this.syncCreate('sites', id, record);
    return record;
  }

  async getByProject(projectId: string): Promise<Site[]> {
    const rows = await db.execute<any>('SELECT * FROM sites WHERE project_id = ? ORDER BY created_at ASC', [projectId]);
    return rows.map(this.mapRow);
  }

  async getById(id: string): Promise<Site | null> {
    const rows = await db.execute<any>('SELECT * FROM sites WHERE id = ?', [id]);
    return rows.length ? this.mapRow(rows[0]) : null;
  }

  async update(id: string, data: Partial<Site>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE sites SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('sites', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM sites WHERE id = ?', [id]);
    await this.syncDelete('sites', id);
  }

  private mapRow(r: any): Site {
    return {
      id: r.id, projectId: r.project_id, name: r.name, latrineCount: r.latrine_count,
      manager: r.manager, address: r.address, notes: r.notes, status: r.status,
      createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Latrines ──
export class LatrineRepository extends BaseRepo {
  async create(data: Omit<Latrine, 'id' | 'createdAt' | 'updatedAt'>): Promise<Latrine> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Latrine = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO latrines (id, site_id, number, status, end_date, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.siteId, record.number || '', record.status, record.endDate || null,
       record.notes || '', record.createdAt, record.updatedAt]
    );
    await this.syncCreate('latrines', id, record);
    return record;
  }

  async getBySite(siteId: string): Promise<Latrine[]> {
    const rows = await db.execute<any>('SELECT * FROM latrines WHERE site_id = ? ORDER BY number ASC', [siteId]);
    return rows.map(this.mapRow);
  }

  async update(id: string, data: Partial<Latrine>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE latrines SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('latrines', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM latrines WHERE id = ?', [id]);
    await this.syncDelete('latrines', id);
  }

  private mapRow(r: any): Latrine {
    return {
      id: r.id, siteId: r.site_id, number: r.number, status: r.status,
      endDate: r.end_date, notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Members ──
export class MemberRepository extends BaseRepo {
  async create(data: Omit<Member, 'id' | 'createdAt' | 'updatedAt'>): Promise<Member> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Member = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO members (id, project_id, name, role, phone, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.name, record.role || '', record.phone || '',
       record.notes || '', record.createdAt, record.updatedAt]
    );
    await this.syncCreate('members', id, record);
    return record;
  }

  async getByProject(projectId: string): Promise<Member[]> {
    const rows = await db.execute<any>('SELECT * FROM members WHERE project_id = ? ORDER BY name ASC', [projectId]);
    return rows.map(this.mapRow);
  }

  async update(id: string, data: Partial<Member>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE members SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('members', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM members WHERE id = ?', [id]);
    await this.syncDelete('members', id);
  }

  private mapRow(r: any): Member {
    return {
      id: r.id, projectId: r.project_id, name: r.name, role: r.role,
      phone: r.phone, notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Reports ──
export class ReportRepository extends BaseRepo {
  async create(data: Omit<Report, 'id' | 'createdAt' | 'updatedAt'>): Promise<Report> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Report = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO reports (id, project_id, site_id, date, weather, latrines_completed, latrines_in_progress,
        team_present, workforce_masons, workforce_carpenters, workforce_plumbers,
        workforce_laborers, workforce_other, materials_delivered, materials_used,
        tasks, issues, inspections, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.siteId || null, record.date, record.weather || '',
       record.latrinesCompleted, record.latrinesInProgress, record.teamPresent || '',
       record.workforceMasons, record.workforceCarpenters, record.workforcePlumbers,
       record.workforceLaborers, record.workforceOther, record.materialsDelivered || '',
       record.materialsUsed || '', record.tasks || '', record.issues || '',
       record.inspections || '', record.notes || '', record.createdAt, record.updatedAt]
    );
    await this.syncCreate('reports', id, record);
    return record;
  }

  async getByProject(projectId: string): Promise<Report[]> {
    const rows = await db.execute<any>('SELECT * FROM reports WHERE project_id = ? ORDER BY date DESC', [projectId]);
    return rows.map(this.mapRow);
  }

  async update(id: string, data: Partial<Report>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE reports SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('reports', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM reports WHERE id = ?', [id]);
    await this.syncDelete('reports', id);
  }

  private mapRow(r: any): Report {
    return {
      id: r.id, projectId: r.project_id, siteId: r.site_id, date: r.date, weather: r.weather,
      latrinesCompleted: r.latrines_completed, latrinesInProgress: r.latrines_in_progress,
      teamPresent: r.team_present, workforceMasons: r.workforce_masons,
      workforceCarpenters: r.workforce_carpenters, workforcePlumbers: r.workforce_plumbers,
      workforceLaborers: r.workforce_laborers, workforceOther: r.workforce_other,
      materialsDelivered: r.materials_delivered, materialsUsed: r.materials_used,
      tasks: r.tasks, issues: r.issues, inspections: r.inspections, notes: r.notes,
      createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Transactions ──
export class TransactionRepository extends BaseRepo {
  async create(data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Transaction = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO transactions (id, project_id, type, category, amount, description, date, site, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.type, record.category, record.amount,
       record.description, record.date, record.site || '', record.notes || '',
       record.createdAt, record.updatedAt]
    );
    await this.syncCreate('transactions', id, record);
    return record;
  }

  async getByProject(projectId: string): Promise<Transaction[]> {
    const rows = await db.execute<any>('SELECT * FROM transactions WHERE project_id = ? ORDER BY date DESC', [projectId]);
    return rows.map(this.mapRow);
  }

  async update(id: string, data: Partial<Transaction>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE transactions SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('transactions', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM transactions WHERE id = ?', [id]);
    await this.syncDelete('transactions', id);
  }

  private mapRow(r: any): Transaction {
    return {
      id: r.id, projectId: r.project_id, type: r.type, category: r.category,
      amount: r.amount, description: r.description, date: r.date, site: r.site,
      notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Partners ──
export class PartnerRepository extends BaseRepo {
  async create(data: Omit<Partner, 'id' | 'createdAt' | 'updatedAt'>): Promise<Partner> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Partner = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO partners (id, project_id, name, contact, latrines_financed, price_per_unit,
        advance_pct, advance_received, sites, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.name, record.contact || '', record.latrinesFinanced,
       record.pricePerUnit, record.advancePct, record.advanceReceived,
       record.sites || '', record.notes || '', record.createdAt, record.updatedAt]
    );
    await this.syncCreate('partners', id, record);
    return record;
  }

  async getByProject(projectId: string): Promise<Partner[]> {
    const rows = await db.execute<any>('SELECT * FROM partners WHERE project_id = ? ORDER BY name ASC', [projectId]);
    return rows.map(this.mapRow);
  }

  async update(id: string, data: Partial<Partner>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE partners SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('partners', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM partners WHERE id = ?', [id]);
    await this.syncDelete('partners', id);
  }

  private mapRow(r: any): Partner {
    return {
      id: r.id, projectId: r.project_id, name: r.name, contact: r.contact,
      latrinesFinanced: r.latrines_financed, pricePerUnit: r.price_per_unit,
      advancePct: r.advance_pct, advanceReceived: r.advance_received,
      sites: r.sites, notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Logistics ──
export class LogisticsRepository extends BaseRepo {
  async create(data: Omit<Logistics, 'id' | 'createdAt' | 'updatedAt'>): Promise<Logistics> {
    const now = new Date().toISOString();
    const id = uuidv4();
    const record: Logistics = { ...data, id, createdAt: now, updatedAt: now };
    await db.run(
      `INSERT INTO logistics (id, project_id, fournisseur, site_id, materiel, quantite, unite,
        date_depart, date_reception_tpe, date_reception_finale, quantite_recue,
        photo_path, statut, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.fournisseur, record.siteId || null,
       record.materiel, record.quantite, record.unite || '', record.dateDepart || null,
       record.dateReceptionTpe || null, record.dateReceptionFinale || null,
       record.quantiteRecue || null, record.photoPath || '', record.statut || 'planifie',
       record.notes || '', record.createdAt, record.updatedAt]
    );
    await this.syncCreate('logistics', id, record);
    return record;
  }

  async getByProject(projectId: string): Promise<Logistics[]> {
    const rows = await db.execute<any>('SELECT * FROM logistics WHERE project_id = ? ORDER BY created_at DESC', [projectId]);
    return rows.map(this.mapRow);
  }

  async update(id: string, data: Partial<Logistics>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(data)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = ?`);
      values.push(v ?? '');
    }
    values.push(new Date().toISOString(), id);
    await db.run(`UPDATE logistics SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`, values);
    await this.syncUpdate('logistics', id, data);
  }

  async delete(id: string): Promise<void> {
    await db.run('DELETE FROM logistics WHERE id = ?', [id]);
    await this.syncDelete('logistics', id);
  }

  private mapRow(r: any): Logistics {
    return {
      id: r.id, projectId: r.project_id, fournisseur: r.fournisseur, siteId: r.site_id,
      materiel: r.materiel, quantite: r.quantite, unite: r.unite,
      dateDepart: r.date_depart, dateReceptionTpe: r.date_reception_tpe,
      dateReceptionFinale: r.date_reception_finale, quantiteRecue: r.quantite_recue,
      photoPath: r.photo_path, statut: r.statut, notes: r.notes,
      createdAt: r.created_at, updatedAt: r.updated_at
    };
  }
}

// ── Materials per Latrine ──
export class MaterialRepository {
  async create(data: Omit<Material, 'id'>): Promise<Material> {
    const id = uuidv4();
    const record: Material = { ...data, id };
    await db.run(
      `INSERT INTO materials_per_latrine (id, project_id, name, unit, qty, category, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.name, record.unit || '', record.qty,
       record.category, record.sortOrder || 0]
    );
    return record;
  }

  async getByProject(projectId: string): Promise<Material[]> {
    const rows = await db.execute<any>(
      'SELECT * FROM materials_per_latrine WHERE project_id = ? ORDER BY sort_order ASC, category ASC',
      [projectId]
    );
    return rows.map((r: any) => ({
      id: r.id, projectId: r.project_id, name: r.name, unit: r.unit,
      qty: r.qty, category: r.category, sortOrder: r.sort_order
    }));
  }

  async bulkReplace(projectId: string, items: Omit<Material, 'id'>[]): Promise<void> {
    await db.run('DELETE FROM materials_per_latrine WHERE project_id = ?', [projectId]);
    for (let i = 0; i < items.length; i++) {
      await this.create({ ...items[i], projectId, sortOrder: i });
    }
  }
}

// ── Devis Items ──
export class DevisRepository {
  async create(data: Omit<DevisItem, 'id'>): Promise<DevisItem> {
    const id = uuidv4();
    const record: DevisItem = { ...data, id };
    await db.run(
      `INSERT INTO devis_items (id, project_id, category, name, unit, qty, price, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, record.projectId, record.category, record.name, record.unit || '',
       record.qty, record.price, record.sortOrder || 0]
    );
    return record;
  }

  async getByProject(projectId: string): Promise<DevisItem[]> {
    const rows = await db.execute<any>(
      'SELECT * FROM devis_items WHERE project_id = ? ORDER BY sort_order ASC, category ASC',
      [projectId]
    );
    return rows.map((r: any) => ({
      id: r.id, projectId: r.project_id, category: r.category, name: r.name,
      unit: r.unit, qty: r.qty, price: r.price, sortOrder: r.sort_order
    }));
  }

  async bulkReplace(projectId: string, items: Omit<DevisItem, 'id'>[]): Promise<void> {
    await db.run('DELETE FROM devis_items WHERE project_id = ?', [projectId]);
    for (let i = 0; i < items.length; i++) {
      await this.create({ ...items[i], projectId, sortOrder: i });
    }
  }
}

export const projectRepo = new ProjectRepository();
export const siteRepo = new SiteRepository();
export const latrineRepo = new LatrineRepository();
export const memberRepo = new MemberRepository();
export const reportRepo = new ReportRepository();
export const transactionRepo = new TransactionRepository();
export const partnerRepo = new PartnerRepository();
export const logisticsRepo = new LogisticsRepository();
export const materialRepo = new MaterialRepository();
export const devisRepo = new DevisRepository();

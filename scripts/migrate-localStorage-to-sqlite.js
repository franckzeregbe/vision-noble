import { db } from '../database/sqlite-service.js';
import { v4 as uuidv4 } from 'uuid';

const PROJS_KEY = 'vision_noble_projects_list';
const CUR_KEY = 'vision_noble_current_proj';

function projKey(id) { return 'vision_noble_data_' + id }

async function migrateAll() {
  try {
    await db.initialize();

    if (localStorage.getItem('vision_noble_migrated') === 'true') {
      console.log('Migration already completed.');
      return { success: true, processed: 0, errors: 0 };
    }

    const projectList = JSON.parse(localStorage.getItem(PROJS_KEY) || '[]');
    const currentId = localStorage.getItem(CUR_KEY);
    let totalProcessed = 0;
    let totalErrors = 0;

    for (const meta of projectList) {
      const id = meta.id;
      const raw = localStorage.getItem(projKey(id));
      if (!raw) continue;

      let data;
      try { data = JSON.parse(raw) } catch { totalErrors++; continue }
      if (!data || !data.project) continue;

      const now = new Date().toISOString();
      const p = data.project;

      await db.run(
        `INSERT OR REPLACE INTO projects (id, name, owner, total_latrines, months, monthly_target, start_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, p.name, meta.owner || '', p.totalLatrines || 0, p.months || 1,
         p.monthlyTarget || 0, p.startDate || null, meta.createdAt || now, now]
      );
      totalProcessed++;

      for (const site of data.sites || []) {
        const siteId = site.id || uuidv4();
        await db.run(
          `INSERT OR REPLACE INTO sites (id, project_id, name, latrine_count, manager, address, notes, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [siteId, id, site.name, site.count || 1, site.manager || '',
           site.address || '', site.notes || '', 'planifie', site.createdAt || now, now]
        );
        totalProcessed++;

        for (const latrine of site.latrines || []) {
          await db.run(
            `INSERT OR REPLACE INTO latrines (id, site_id, number, status, end_date, notes, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [latrine.id || uuidv4(), siteId, latrine.number || '', latrine.status || 'planifie',
             latrine.endDate || null, latrine.notes || '', latrine.createdAt || now, now]
          );
          totalProcessed++;
        }
      }

      for (const member of data.members || []) {
        await db.run(
          `INSERT OR REPLACE INTO members (id, project_id, name, role, phone, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [member.id || uuidv4(), id, member.name, member.role || '',
           member.phone || '', member.notes || '', member.createdAt || now, now]
        );
        totalProcessed++;
      }

      for (const r of data.reports || []) {
        await db.run(
          `INSERT OR REPLACE INTO reports (id, project_id, site_id, date, weather,
            latrines_completed, latrines_in_progress, team_present,
            workforce_masons, workforce_carpenters, workforce_plumbers,
            workforce_laborers, workforce_other, materials_delivered, materials_used,
            tasks, issues, inspections, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [r.id || uuidv4(), id, r.site || null, r.date || now, r.weather || '',
           r.completed || 0, r.inprogress || 0, r.team || '',
           r.workforce?.masons || 0, r.workforce?.carpenters || 0,
           r.workforce?.plumbers || 0, r.workforce?.laborers || 0,
           r.workforce?.other || 0, r.materialsDelivered || '',
           r.materialsUsed || '', r.tasks || '', r.issues || '',
           r.inspections || '', r.notes || '', r.createdAt || now, now]
        );
        totalProcessed++;
      }

      for (const tx of data.finances?.entries || []) {
        await db.run(
          `INSERT OR REPLACE INTO transactions (id, project_id, type, category, amount, description, date, site, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [tx.id || uuidv4(), id, tx.type || 'expense', tx.category || '',
           tx.amount || 0, tx.desc || '', tx.date || now, tx.site || '',
           tx.notes || '', tx.createdAt || now, now]
        );
        totalProcessed++;
      }

      for (const pn of data.partners || []) {
        await db.run(
          `INSERT OR REPLACE INTO partners (id, project_id, name, contact, latrines_financed,
            price_per_unit, advance_pct, advance_received, sites, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [pn.id || uuidv4(), id, pn.name, pn.contact || '', pn.latrines || 1,
           pn.pricePerUnit || 0, pn.advancePct || 0, pn.advanceReceived || 0,
           pn.sites || '', pn.notes || '', pn.createdAt || now, now]
        );
        totalProcessed++;
      }

      for (const l of data.logistics || []) {
        await db.run(
          `INSERT OR REPLACE INTO logistics (id, project_id, fournisseur, site_id, materiel,
            quantite, unite, date_depart, date_reception_tpe, date_reception_finale,
            quantite_recue, statut, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [l.id || uuidv4(), id, l.fournisseur || '', l.site || null,
           l.materiel || '', l.quantite || 1, l.unite || '', l.dateDepart || null,
           l.dateReceptionTpe || null, l.dateReceptionFinale || null,
           l.quantiteRecue || null, l.statut || 'planifie', l.notes || '',
           l.createdAt || now, now]
        );
        totalProcessed++;
      }

      for (let i = 0; i < (data.materialsPerLatrine || []).length; i++) {
        const m = data.materialsPerLatrine[i];
        await db.run(
          `INSERT INTO materials_per_latrine (id, project_id, name, unit, qty, category, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [uuidv4(), id, m.name, m.unit || '', m.qty || 0, m.category || '', i]
        );
        totalProcessed++;
      }

      const devis = data.devisPerLatrine;
      if (devis?.depenses) {
        let order = 0;
        for (const cat of devis.depenses) {
          for (const item of cat.items || []) {
            await db.run(
              `INSERT INTO devis_items (id, project_id, category, name, unit, qty, price, sort_order)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [uuidv4(), id, cat.category, item.name, item.unit || '',
               item.qty || 0, item.price || 0, order++]
            );
            totalProcessed++;
          }
        }
      }
    }

    localStorage.setItem('vision_noble_migrated', 'true');
    localStorage.setItem('vision_noble_migration_date', new Date().toISOString());

    console.log(`Migration complete: ${totalProcessed} records processed, ${totalErrors} errors`);
    return { success: true, processed: totalProcessed, errors: totalErrors };
  } catch (e) {
    console.error('Migration failed:', e);
    return { success: false, processed: 0, errors: 1 };
  }
}

if (typeof window !== 'undefined') {
  window.runMigration = () => migrateAll();
  window.resetMigration = () => {
    localStorage.removeItem('vision_noble_migrated');
    localStorage.removeItem('vision_noble_migration_date');
  };
  window.getMigrationStatus = () => ({
    completed: localStorage.getItem('vision_noble_migrated') === 'true',
    date: localStorage.getItem('vision_noble_migration_date')
  });
}

export { migrateAll };

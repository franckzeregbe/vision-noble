export interface SyncConfig {
  supabaseUrl: string;
  supabaseKey: string;
  batchSize?: number;
  maxRetries?: number;
  retryDelay?: number;
}

export interface DatabaseConfig {
  name?: string;
  location?: 'default' | 'Library' | string;
  androidDatabasePath?: string;
}

export interface PhotoOptions {
  quality?: number;
  allowEditing?: boolean;
  resultType?: 'base64' | 'uri' | 'blob';
  source?: 'photo' | 'library' | 'prompt';
  width?: number;
  height?: number;
}

export interface MigrationResult {
  success: boolean;
  processed: number;
  errors: number;
}

export interface SyncQueueStatus {
  pending: number;
  syncing: number;
  failed: number;
}

export interface PhotoInfo {
  id: string;
  entityType: string;
  entityId: string;
  filePath: string;
  thumbnailPath?: string;
  fileSize?: number;
  mimeType?: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  owner?: string;
  totalLatrines: number;
  months: number;
  monthlyTarget: number;
  startDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Site {
  id: string;
  projectId: string;
  name: string;
  latrineCount: number;
  manager?: string;
  address?: string;
  notes?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface Latrine {
  id: string;
  siteId: string;
  number?: string;
  status: string;
  endDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  projectId: string;
  name: string;
  role?: string;
  phone?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  projectId: string;
  siteId?: string;
  date: string;
  weather?: string;
  latrinesCompleted: number;
  latrinesInProgress: number;
  teamPresent?: string;
  workforceMasons: number;
  workforceCarpenters: number;
  workforcePlumbers: number;
  workforceLaborers: number;
  workforceOther: number;
  materialsDelivered?: string;
  materialsUsed?: string;
  tasks?: string;
  issues?: string;
  inspections?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  projectId: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  date: string;
  site?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Partner {
  id: string;
  projectId: string;
  name: string;
  contact?: string;
  latrinesFinanced: number;
  pricePerUnit: number;
  advancePct: number;
  advanceReceived: number;
  sites?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Logistics {
  id: string;
  projectId: string;
  fournisseur: string;
  siteId?: string;
  materiel: string;
  quantite: number;
  unite?: string;
  dateDepart?: string;
  dateReceptionTpe?: string;
  dateReceptionFinale?: string;
  quantiteRecue?: number;
  photoPath?: string;
  statut: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Material {
  id: string;
  projectId: string;
  name: string;
  unit?: string;
  qty: number;
  category: string;
  sortOrder: number;
}

export interface DevisItem {
  id: string;
  projectId: string;
  category: string;
  name: string;
  unit?: string;
  qty: number;
  price: number;
  sortOrder: number;
}

export interface LocalStorageData {
  project: {
    name: string;
    startDate: string;
    totalLatrines: number;
    months: number;
    monthlyTarget: number;
  };
  sites: any[];
  members: any[];
  reports: any[];
  partners: any[];
  finances: { budget: number; entries: any[] };
  logistics: any[];
  materialsPerLatrine: any[];
  devisPerLatrine: { depenses: any[]; prixLatrine: number; marge1Base: any };
}

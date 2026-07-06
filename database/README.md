# SQLite & Supabase Migration

## Setup

```bash
npm install @capacitor/core @supabase/supabase-js uuid
npx cap sync
```

## Schema (9 Tables)

1. **users** - User accounts and profiles
2. **goals** - Main goal records
3. **tasks** - Tasks linked to goals
4. **habits** - Recurring habit tracking
5. **habit_logs** - Daily habit completion logs
6. **achievements** - User achievements/badges
7. **journals** - Daily journal entries
8. **photos** - Photo metadata references
9. **sync_queue** - Pending sync operations

## Usage

### Initialize Database
```typescript
import { db, initializeSupabase, syncManager } from './database';

// Initialize SQLite
await db.initialize();

// Initialize Supabase sync
initializeSupabase({
  supabaseUrl: 'YOUR_SUPABASE_URL',
  supabaseKey: 'YOUR_SUPABASE_KEY'
});

// Start auto-sync (every 30 seconds when online)
syncManager.startAutoSync(30000);
```

### Run Migration
```typescript
import { migration } from './database';

const result = await migration.runFullMigration();
console.log(result); // { success: true, processed: X, errors: Y }
```

### Use Repositories
```typescript
import { goalRepo, taskRepo, habitRepo, journalRepo } from './database';

// Create a goal
const goal = await goalRepo.create({
  userId: 'user-id',
  title: 'My Goal',
  description: 'Goal description',
  targetDate: '2026-12-31'
});

// Get all goals
const goals = await goalRepo.getAll('user-id');
```

## Photo Storage

Photos are stored in the filesystem under `photos/` directory. The database stores the relative path.

```typescript
import { photoService } from './database';

// Save base64 photo to filesystem
const filePath = await photoService.savePhoto(base64Data, 'goal', goalId);
```
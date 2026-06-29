import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

// A robust localStorage-backed stub for Web
class WebDB {
  private emailPrefix: string = 'default';

  public setEmail(email: string | null) {
    if (!email) {
      this.emailPrefix = 'default';
    } else {
      this.emailPrefix = btoa(email.toLowerCase().trim()).replace(/=/g, '');
    }
  }

  private getTable(table: string): any[] {
    if (typeof window === 'undefined') return [];
    const data = window.localStorage.getItem(`fittrack_web_${this.emailPrefix}_${table}`);
    return data ? JSON.parse(data) : [];
  }

  private setTable(table: string, data: any[]) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(`fittrack_web_${this.emailPrefix}_${table}`, JSON.stringify(data));
  }

  async execAsync(query: string) {
    console.log('[WebDB] execAsync:', query);
    // Initialize profile if not exists
    const profiles = this.getTable('profile');
    if (profiles.length === 0) {
      this.setTable('profile', [{
        id: 1, name: '', age: 0, weight: 0, height: 0,
        goal: 'lose_weight', activity: 'moderate', onboarded: 0, logged_in: 0,
        sex: 'male', goal_rate: 0.5
      }]);
    }
  }

  async runAsync(query: string, args: any[] = []) {
    console.log('[WebDB] runAsync:', query, args);
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('update profile')) {
      const p = this.getTable('profile')[0] || { id: 1 };
      
      // Basic mock parsing for specific updates used in our app
      if (lowerQuery.includes('logged_in = 1')) {
        p.logged_in = 1;
      } else if (lowerQuery.includes('logged_in = 0')) {
        p.logged_in = 0;
      } else if (lowerQuery.includes('onboarded=1') || lowerQuery.includes('onboarded = 1')) {
        // [name, age, weight, height, goal, activity, sex, goal_rate]
        p.name = args[0]; p.age = args[1]; p.weight = args[2];
        p.height = args[3]; p.goal = args[4]; p.activity = args[5];
        p.sex = args[6] || 'male'; p.goal_rate = args[7] || 0.5;
        p.onboarded = 1;
      } else if (lowerQuery.includes("name=''")) {
        // reset
        p.name = ''; p.age = 0; p.weight = 0; p.height = 0;
        p.goal = 'lose_weight'; p.activity = 'moderate'; p.onboarded = 0;
        p.sex = 'male'; p.goal_rate = 0.5;
      }
      this.setTable('profile', [p]);
      return { changes: 1, lastInsertRowId: 1 };
    }

    if (lowerQuery.includes('insert into activities')) {
      const acts = this.getTable('activities');
      // [type, duration, distance, calories, date, notes, icon]
      const newAct = {
        id: acts.length + 1,
        type: args[0], duration: args[1], distance: args[2],
        calories: args[3], date: args[4], notes: args[5], icon: args[6]
      };
      acts.push(newAct);
      this.setTable('activities', acts);
      return { changes: 1, lastInsertRowId: newAct.id };
    }

    if (lowerQuery.includes('delete from activities')) {
      const acts = this.getTable('activities').filter((a: any) => a.id !== args[0]);
      this.setTable('activities', acts);
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (lowerQuery.includes('insert into water_log')) {
      const water = this.getTable('water_log');
      const newWater = { id: water.length + 1, amount: args[0], date: args[1] };
      water.push(newWater);
      this.setTable('water_log', water);
      return { changes: 1, lastInsertRowId: newWater.id };
    }

    if (lowerQuery.includes('insert into weight_log')) {
      const weightLog = this.getTable('weight_log');
      const newWeight = { id: weightLog.length + 1, weight: args[0], date: args[1] };
      weightLog.push(newWeight);
      this.setTable('weight_log', weightLog);
      return { changes: 1, lastInsertRowId: newWeight.id };
    }

    if (lowerQuery.includes('insert into urine_log')) {
      const urineLog = this.getTable('urine_log');
      const newUrine = { id: urineLog.length + 1, color: args[0], date: args[1] };
      urineLog.push(newUrine);
      this.setTable('urine_log', urineLog);
      return { changes: 1, lastInsertRowId: newUrine.id };
    }

    if (lowerQuery.includes('insert into food_log')) {
      const foods = this.getTable('food_log');
      const newFood = { id: foods.length + 1, name: args[0], calories: args[1], protein: args[2] || 0, carbs: args[3] || 0, fat: args[4] || 0, date: args[5] };
      foods.push(newFood);
      this.setTable('food_log', foods);
      return { changes: 1, lastInsertRowId: newFood.id };
    }

    if (lowerQuery.includes('delete from food_log')) {
      const foods = this.getTable('food_log').filter((a: any) => a.id !== args[0]);
      this.setTable('food_log', foods);
      return { changes: 1, lastInsertRowId: 0 };
    }

    return { changes: 0, lastInsertRowId: 0 };
  }

  async getFirstAsync<T>(query: string, args: any[] = []): Promise<T | null> {
    const lowerQuery = query.toLowerCase();
    if (lowerQuery.includes('from profile')) {
      return (this.getTable('profile')[0] as T) || null;
    }
    if (lowerQuery.includes('from activities') && lowerQuery.includes('count(*)')) {
      const acts = this.getTable('activities');
      const totalCalories = acts.reduce((s: number, a: any) => s + (a.calories || 0), 0);
      const totalDuration = acts.reduce((s: number, a: any) => s + (a.duration || 0), 0);
      return { totalWorkouts: acts.length, totalCalories, totalDuration, avgDuration: acts.length ? totalDuration / acts.length : 0 } as any;
    }
    return null;
  }

  async getAllAsync<T>(query: string, args: any[] = []): Promise<T[]> {
    const lowerQuery = query.toLowerCase();
    if (lowerQuery.includes('from activities')) {
      const acts = this.getTable('activities');
      if (args[0] && typeof args[0] === 'string' && args[0].includes('%')) {
        // Mock LIKE '%date%'
        const dateFilter = args[0].replace(/%/g, '');
        return acts.filter((a: any) => a.date.includes(dateFilter)).reverse() as T[];
      }
      return acts.reverse() as T[]; // return newest first
    }
    if (lowerQuery.includes('from water_log')) {
      const water = this.getTable('water_log');
      if (args[0] && typeof args[0] === 'string' && args[0].includes('%')) {
        const dateFilter = args[0].replace(/%/g, '');
        return water.filter((a: any) => a.date.includes(dateFilter)) as T[];
      }
      return water.reverse() as T[];
    }
    if (lowerQuery.includes('from urine_log')) {
      const urine = this.getTable('urine_log');
      if (args[0] && typeof args[0] === 'string' && args[0].includes('%')) {
        const dateFilter = args[0].replace(/%/g, '');
        return urine.filter((u: any) => u.date.includes(dateFilter)).reverse() as T[];
      }
      return urine.reverse() as T[];
    }
    if (lowerQuery.includes('from weight_log')) {
      const weights = this.getTable('weight_log');
      return weights.reverse() as T[];
    }
    if (lowerQuery.includes('from food_log')) {
      const food = this.getTable('food_log');
      if (args[0] && typeof args[0] === 'string' && args[0].includes('%')) {
        const dateFilter = args[0].replace(/%/g, '');
        return food.filter((a: any) => a.date.includes(dateFilter)).reverse() as T[];
      }
      return food.reverse() as T[];
    }
    if (lowerQuery.includes('from goals')) {
      return [] as T[];
    }
    return [];
  }
}

const webDB = new WebDB();

export const initDB = async (email?: string | null) => {
  if (Platform.OS === 'web') {
    if (email) webDB.setEmail(email);
    await webDB.execAsync('INIT');
    return;
  }
  try {
    const dbName = email 
      ? `fittrack_v2_${btoa(email.toLowerCase().trim()).replace(/=/g, '')}.db`
      : 'fittrack_v2.db';
      
    db = await SQLite.openDatabaseAsync(dbName);
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS profile (
        id          INTEGER PRIMARY KEY CHECK (id = 1),
        name        TEXT    NOT NULL DEFAULT '',
        age         INTEGER NOT NULL DEFAULT 0,
        weight      REAL    NOT NULL DEFAULT 0,
        height      REAL    NOT NULL DEFAULT 0,
        goal        TEXT    NOT NULL DEFAULT 'lose_weight',
        activity    TEXT    NOT NULL DEFAULT 'moderate',
        onboarded   INTEGER NOT NULL DEFAULT 0,
        logged_in   INTEGER NOT NULL DEFAULT 0,
        sex         TEXT    NOT NULL DEFAULT 'male',
        goal_rate   REAL    NOT NULL DEFAULT 0.5
      );

      CREATE TABLE IF NOT EXISTS activities (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        type      TEXT    NOT NULL,
        duration  INTEGER NOT NULL,
        distance  REAL    DEFAULT 0,
        calories  INTEGER NOT NULL DEFAULT 0,
        date      TEXT    NOT NULL,
        notes     TEXT    DEFAULT '',
        icon      TEXT    NOT NULL DEFAULT 'barbell'
      );

      CREATE TABLE IF NOT EXISTS water_log (
        id     INTEGER PRIMARY KEY AUTOINCREMENT,
        amount REAL    NOT NULL,
        date   TEXT    NOT NULL
      );

      CREATE TABLE IF NOT EXISTS food_log (
        id       INTEGER PRIMARY KEY AUTOINCREMENT,
        name     TEXT    NOT NULL,
        calories INTEGER NOT NULL,
        protein  INTEGER NOT NULL DEFAULT 0,
        carbs    INTEGER NOT NULL DEFAULT 0,
        fat      INTEGER NOT NULL DEFAULT 0,
        date     TEXT    NOT NULL
      );

      CREATE TABLE IF NOT EXISTS weight_log (
        id     INTEGER PRIMARY KEY AUTOINCREMENT,
        weight REAL    NOT NULL,
        date   TEXT    NOT NULL
      );

      CREATE TABLE IF NOT EXISTS urine_log (
        id     INTEGER PRIMARY KEY AUTOINCREMENT,
        color  INTEGER NOT NULL,
        date   TEXT    NOT NULL
      );
    `);

    try { await db.execAsync('ALTER TABLE profile ADD COLUMN logged_in INTEGER DEFAULT 0'); } catch (e) {}
    try { await db.execAsync('ALTER TABLE profile ADD COLUMN sex TEXT DEFAULT "male"'); } catch (e) {}
    try { await db.execAsync('ALTER TABLE profile ADD COLUMN goal_rate REAL DEFAULT 0.5'); } catch (e) {}

    const profileExists = await db.getFirstAsync('SELECT id FROM profile WHERE id = 1');
    if (!profileExists) {
      await db.runAsync(
        'INSERT INTO profile (id, name, age, weight, height, goal, activity, onboarded, logged_in, sex, goal_rate) VALUES (1, \'\', 0, 0, 0, \'lose_weight\', \'moderate\', 0, 0, \'male\', 0.5)'
      );
    }
    console.log(`[DB] Native DB Initialized successfully: ${dbName}`);
  } catch (e) {
    console.error('[DB] Native Init error:', e);
  }
};

export const getDB = (): SQLite.SQLiteDatabase => {
  if (Platform.OS === 'web') return webDB as any;
  if (!db) throw new Error('[DB] Not initialized. Did you call initDB?');
  return db;
};

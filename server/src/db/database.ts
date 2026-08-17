import fs from 'fs';
import path from 'path';
import { ENV } from '../config/env';
import {
  UserEntity,
  FarmerEntity,
  OwnerEntity,
  MachineryEntity,
  MachineryAvailabilityEntity,
  MaintenanceEntity,
  BookingEntity,
  PaymentEntity,
  RefundEntity,
  PayoutEntity,
  HandoverEntity,
  ReturnEntity,
  DisputeEntity,
  ReviewEntity,
  ConversationEntity,
  MessageEntity,
  MessageReportEntity,
  NotificationEntity,
  FavoriteEntity,
  AuditLogEntity,
  DemandDataEntity,
  SmartRecommendationEntity
} from './schema';
import { getSeedData } from './seed';

export interface DatabaseTables {
  users: UserEntity[];
  farmers: FarmerEntity[];
  owners: OwnerEntity[];
  machinery: MachineryEntity[];
  availability: MachineryAvailabilityEntity[];
  maintenance: MaintenanceEntity[];
  bookings: BookingEntity[];
  payments: PaymentEntity[];
  refunds: RefundEntity[];
  payouts: PayoutEntity[];
  handovers: HandoverEntity[];
  returns: ReturnEntity[];
  disputes: DisputeEntity[];
  reviews: ReviewEntity[];
  conversations: ConversationEntity[];
  messages: MessageEntity[];
  messageReports: MessageReportEntity[];
  notifications: NotificationEntity[];
  favorites: FavoriteEntity[];
  auditLogs: AuditLogEntity[];
  demandData: DemandDataEntity[];
  recommendations: SmartRecommendationEntity[];
}

export class RelationalDatabase {
  private data: DatabaseTables;
  private filePath: string;
  private isSaving = false;
  private savePending = false;

  constructor() {
    const dataDir = path.resolve(process.cwd(), ENV.DATA_DIR);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.filePath = path.join(dataDir, 'krishi_mitra_db.json');
    this.data = this.loadOrCreate();
  }

  private loadOrCreate(): DatabaseTables {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed.users && parsed.machinery && parsed.bookings) {
          parsed.messageReports = parsed.messageReports || [];
          parsed.auditLogs = parsed.auditLogs || [];
          parsed.favorites = parsed.favorites || [];
          parsed.refunds = parsed.refunds || [];
          parsed.payouts = parsed.payouts || [];
          parsed.handovers = parsed.handovers || [];
          parsed.returns = parsed.returns || [];
          parsed.disputes = parsed.disputes || [];
          parsed.reviews = parsed.reviews || [];
          parsed.conversations = parsed.conversations || [];
          parsed.messages = parsed.messages || [];
          parsed.notifications = parsed.notifications || [];
          return parsed as DatabaseTables;
        }
      }
    } catch (err) {
      console.warn('[Database] Failed to read existing database file, rebuilding from seed:', err);
    }

    const seed = getSeedData();
    this.saveDirect(seed);
    return seed;
  }

  private saveDirect(data: DatabaseTables) {
    try {
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('[Database] Failed to write database to disk:', err);
    }
  }

  public persist() {
    if (this.isSaving) {
      this.savePending = true;
      return;
    }
    this.isSaving = true;
    setTimeout(() => {
      this.saveDirect(this.data);
      this.isSaving = false;
      if (this.savePending) {
        this.savePending = false;
        this.persist();
      }
    }, 20);
  }

  public resetToSeed(): DatabaseTables {
    const seed = getSeedData();
    this.data = seed;
    this.saveDirect(seed);
    return this.data;
  }

  // Generic collection helpers
  public getTable<K extends keyof DatabaseTables>(tableName: K): DatabaseTables[K] {
    return this.data[tableName];
  }

  public findById<K extends keyof DatabaseTables>(tableName: K, id: string): any {
    const list = this.data[tableName] as any[];
    return list.find(item => item.id === id) || null;
  }

  public find<K extends keyof DatabaseTables>(tableName: K, predicate?: (item: any) => boolean): any[] {
    const list = this.data[tableName] as any[];
    return predicate ? list.filter(predicate) : [...list];
  }

  public findOne<K extends keyof DatabaseTables>(tableName: K, predicate: (item: any) => boolean): any {
    const list = this.data[tableName] as any[];
    return list.find(predicate) || null;
  }

  public create<K extends keyof DatabaseTables>(tableName: K, item: any): any {
    const list = this.data[tableName] as any[];
    list.unshift(item);
    this.persist();
    return item;
  }

  public update<K extends keyof DatabaseTables>(tableName: K, id: string, updates: Partial<any>): any {
    const list = this.data[tableName] as any[];
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return null;
    list[index] = { ...list[index], ...updates, updatedAt: new Date().toISOString() };
    this.persist();
    return list[index];
  }

  public delete<K extends keyof DatabaseTables>(tableName: K, id: string): boolean {
    const list = this.data[tableName] as any[];
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return false;
    list.splice(index, 1);
    this.persist();
    return true;
  }

  // Atomic transaction support
  public async transaction<T>(fn: (db: RelationalDatabase) => Promise<T> | T): Promise<T> {
    // Clone snapshot
    const snapshot = JSON.stringify(this.data);
    try {
      const result = await fn(this);
      this.persist();
      return result;
    } catch (error) {
      // Rollback on error
      this.data = JSON.parse(snapshot);
      throw error;
    }
  }
}

export const db = new RelationalDatabase();

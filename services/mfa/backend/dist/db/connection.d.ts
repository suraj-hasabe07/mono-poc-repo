import { Pool, QueryResult, QueryResultRow } from 'pg';
declare const pool: Pool;
/**
 * Execute a query with error handling
 */
export declare function query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>>;
/**
 * Execute a query and return the first row
 */
export declare function queryOne<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<T | null>;
/**
 * Execute a query and return all rows
 */
export declare function queryAll<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<T[]>;
/**
 * Execute a transaction
 */
export declare function transaction<T>(callback: (client: any) => Promise<T>): Promise<T>;
export default pool;
//# sourceMappingURL=connection.d.ts.map
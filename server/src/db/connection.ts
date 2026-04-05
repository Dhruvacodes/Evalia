/**
 * IAAPAS — Oracle Database Connection Module
 * Manages connection pooling, query execution, and stored procedure calls.
 */

import oracledb from 'oracledb';

// ========================
// Custom Error Class
// ========================

export class DatabaseError extends Error {
  public code: string;
  public httpStatus: number;

  constructor(message: string, code: string = 'DB_ERROR', httpStatus: number = 500) {
    super(message);
    this.name = 'DatabaseError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

// ========================
// Helpers
// ========================

/** Convert SNAKE_CASE to camelCase */
function toCamelCase(str: string): string {
  return str.toLowerCase().replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/** Map Oracle result rows (SNAKE_CASE keys) to camelCase */
function mapRowsToCamelCase<T>(rows: any[]): T[] {
  return rows.map(row => {
    const mapped: any = {};
    for (const key of Object.keys(row)) {
      mapped[toCamelCase(key)] = row[key];
    }
    return mapped as T;
  });
}

// ========================
// Pool Management
// ========================

let pool: oracledb.Pool | null = null;

/** Initialize the Oracle connection pool. Call once on app startup. */
export async function initPool(): Promise<void> {
  try {
    oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
    oracledb.autoCommit = true;

    pool = await oracledb.createPool({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECTION_STRING,
      poolMin: 2,
      poolMax: 10,
      poolIncrement: 1,
      poolTimeout: 60,
      enableStatistics: process.env.NODE_ENV === 'development',
    });

    console.log('✅ Oracle connection pool initialized');
  } catch (err: any) {
    console.error('❌ Failed to initialize Oracle pool:', err.message);
    throw new DatabaseError('Failed to connect to Oracle database', 'POOL_INIT_FAILED');
  }
}

/** Get a connection from the pool */
export async function getConnection(): Promise<oracledb.Connection> {
  if (!pool) {
    throw new DatabaseError('Connection pool not initialized. Call initPool() first.', 'POOL_NOT_INIT');
  }
  try {
    return await pool.getConnection();
  } catch (err: any) {
    throw new DatabaseError(`Failed to get connection: ${err.message}`, 'CONN_FAILED');
  }
}

/** Close the connection pool. Call on app shutdown. */
export async function closePool(): Promise<void> {
  if (pool) {
    try {
      await pool.close(10);
      pool = null;
      console.log('🔒 Oracle connection pool closed');
    } catch (err: any) {
      console.error('Error closing pool:', err.message);
    }
  }
}

// ========================
// Query Execution
// ========================

/**
 * Execute a SQL query and return typed, camelCase-mapped results.
 * Automatically gets and releases a connection from the pool.
 */
export async function executeQuery<T = any>(
  sql: string,
  binds: oracledb.BindParameters = {},
  options: oracledb.ExecuteOptions = {}
): Promise<T[]> {
  let connection: oracledb.Connection | null = null;
  try {
    connection = await getConnection();
    const result = await connection.execute(sql, binds, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      ...options,
    });
    return mapRowsToCamelCase<T>(result.rows as any[] || []);
  } catch (err: any) {
    const dbErr = mapOracleError(err);
    throw dbErr;
  } finally {
    if (connection) {
      try { await connection.close(); } catch (_) { /* ignore */ }
    }
  }
}

/**
 * Execute a DML statement (INSERT, UPDATE, DELETE) and return rows affected.
 */
export async function executeDML(
  sql: string,
  binds: oracledb.BindParameters = {},
  autoCommit: boolean = true
): Promise<number> {
  let connection: oracledb.Connection | null = null;
  try {
    connection = await getConnection();
    const result = await connection.execute(sql, binds, { autoCommit });
    return result.rowsAffected || 0;
  } catch (err: any) {
    throw mapOracleError(err);
  } finally {
    if (connection) {
      try { await connection.close(); } catch (_) { /* ignore */ }
    }
  }
}

/**
 * Execute a stored procedure and return OUT params.
 */
export async function executeStoredProcedure(
  procName: string,
  params: oracledb.BindParameters
): Promise<oracledb.Result<unknown>> {
  let connection: oracledb.Connection | null = null;
  try {
    connection = await getConnection();
    // Build the PL/SQL block
    const paramKeys = Object.keys(params as Record<string, any>);
    const paramList = paramKeys.map(k => `:${k}`).join(', ');
    const sql = `BEGIN ${procName}(${paramList}); END;`;
    const result = await connection.execute(sql, params);
    return result;
  } catch (err: any) {
    throw mapOracleError(err);
  } finally {
    if (connection) {
      try { await connection.close(); } catch (_) { /* ignore */ }
    }
  }
}

/**
 * Call a stored procedure that returns a SYS_REFCURSOR and return the rows.
 */
export async function callRefCursor<T = any>(
  procName: string,
  inParams: Record<string, any>,
  cursorParamName: string = 'p_cursor'
): Promise<T[]> {
  let connection: oracledb.Connection | null = null;
  try {
    connection = await getConnection();

    // Build bind params with cursor OUT
    const binds: Record<string, any> = {};
    for (const [key, value] of Object.entries(inParams)) {
      binds[key] = value;
    }
    binds[cursorParamName] = { dir: oracledb.BIND_OUT, type: oracledb.CURSOR };

    // Build PL/SQL call
    const allKeys = Object.keys(binds);
    const paramList = allKeys.map(k => `:${k}`).join(', ');
    const sql = `BEGIN ${procName}(${paramList}); END;`;

    const result = await connection.execute(sql, binds);
    const cursor = (result.outBinds as any)[cursorParamName];

    // Fetch all rows from cursor
    const rows: any[] = [];
    let row;
    while ((row = await cursor.getRow())) {
      rows.push(row);
    }
    await cursor.close();

    return mapRowsToCamelCase<T>(rows);
  } catch (err: any) {
    throw mapOracleError(err);
  } finally {
    if (connection) {
      try { await connection.close(); } catch (_) { /* ignore */ }
    }
  }
}

// ========================
// Error Mapping
// ========================

/** Map Oracle error codes to DatabaseError with appropriate HTTP status */
function mapOracleError(err: any): DatabaseError {
  const message = err.message || 'Unknown database error';

  // ORA-20001: daily session limit
  if (message.includes('ORA-20001')) {
    return new DatabaseError('Daily session limit of 10 reached.', 'DAILY_LIMIT', 429);
  }
  // ORA-00001: unique constraint violated
  if (message.includes('ORA-00001')) {
    return new DatabaseError('Duplicate record - this entry already exists.', 'DUPLICATE', 409);
  }
  // ORA-02291: integrity constraint (FK violation)
  if (message.includes('ORA-02291')) {
    return new DatabaseError('Referenced record not found.', 'FK_VIOLATION', 400);
  }
  // ORA-02292: child records exist
  if (message.includes('ORA-02292')) {
    return new DatabaseError('Cannot delete - related records exist.', 'HAS_CHILDREN', 409);
  }

  return new DatabaseError(message, 'DB_ERROR', 500);
}

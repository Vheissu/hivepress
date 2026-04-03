import { randomBytes } from 'crypto';

export const config = {
  port: parseInt(process.env.PORT || '3001'),
  nodeEnv: process.env.NODE_ENV || 'development',
  dbType: (process.env.DB_TYPE || 'sqlite') as 'sqlite' | 'postgres' | 'mongodb',
  sqlitePath: process.env.SQLITE_PATH || './data/hivepress.db',
  postgresUrl: process.env.DATABASE_URL || '',
  mongoUrl: process.env.MONGODB_URL || '',
  mongoDbName: process.env.MONGODB_DB_NAME || 'hivepress',
  rpcNodes: (process.env.RPC_NODES || 'https://api.hive.blog,https://api.openhive.network,https://rpc.ausbit.dev').split(','),
  jwtSecret: process.env.JWT_SECRET || randomBytes(32).toString('hex'),
  imageProxyEnabled: process.env.IMAGE_PROXY_ENABLED === 'true',
  searchIndexEnabled: process.env.SEARCH_INDEX_ENABLED === 'true',
  analyticsEnabled: process.env.ANALYTICS_ENABLED !== 'false',
  debug: process.env.DEBUG === 'true',
};

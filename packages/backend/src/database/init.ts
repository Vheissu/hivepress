import { getDb } from './db.js';

export async function initDatabase(): Promise<void> {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS site_config (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      role TEXT DEFAULT 'member',
      last_seen TEXT,
      is_banned INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS drafts (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      title TEXT,
      body TEXT,
      tags TEXT,
      community TEXT,
      metadata TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      name TEXT,
      body TEXT,
      tags TEXT,
      metadata TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS scheduled_posts (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      title TEXT,
      body TEXT,
      tags TEXT,
      community TEXT,
      publish_at TEXT,
      status TEXT DEFAULT 'pending',
      metadata TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      type TEXT,
      actor TEXT,
      target_author TEXT,
      target_permlink TEXT,
      message TEXT,
      read INTEGER DEFAULT 0,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS mod_actions (
      id TEXT PRIMARY KEY,
      moderator TEXT NOT NULL,
      action TEXT,
      target_username TEXT,
      target_permlink TEXT,
      reason TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS mod_rules (
      id TEXT PRIMARY KEY,
      type TEXT,
      value TEXT,
      action TEXT,
      enabled INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS analytics_views (
      id TEXT PRIMARY KEY,
      path TEXT,
      username TEXT,
      ip_hash TEXT,
      referrer TEXT,
      user_agent TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS widget_placements (
      id TEXT PRIMARY KEY,
      widget_id TEXT,
      zone TEXT,
      sort_order INTEGER,
      config TEXT
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      menu_location TEXT,
      label TEXT,
      url TEXT,
      sort_order INTEGER,
      parent_id TEXT,
      icon TEXT
    );

    CREATE TABLE IF NOT EXISTS plugin_state (
      plugin_id TEXT PRIMARY KEY,
      enabled INTEGER DEFAULT 0,
      config TEXT
    );

    CREATE TABLE IF NOT EXISTS search_index (
      author TEXT,
      permlink TEXT,
      title TEXT,
      body_text TEXT,
      tags TEXT,
      community TEXT,
      created_at TEXT,
      PRIMARY KEY(author, permlink)
    );
  `);

  // Create indexes for performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_drafts_username ON drafts(username);
    CREATE INDEX IF NOT EXISTS idx_templates_username ON templates(username);
    CREATE INDEX IF NOT EXISTS idx_scheduled_posts_username ON scheduled_posts(username);
    CREATE INDEX IF NOT EXISTS idx_scheduled_posts_status ON scheduled_posts(status);
    CREATE INDEX IF NOT EXISTS idx_notifications_username ON notifications(username);
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(username, read);
    CREATE INDEX IF NOT EXISTS idx_mod_actions_moderator ON mod_actions(moderator);
    CREATE INDEX IF NOT EXISTS idx_analytics_views_path ON analytics_views(path);
    CREATE INDEX IF NOT EXISTS idx_analytics_views_created ON analytics_views(created_at);
    CREATE INDEX IF NOT EXISTS idx_search_index_title ON search_index(title);
  `);
}

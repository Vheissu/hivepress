export interface HiveNotification {
  id: string;
  type: 'reply' | 'mention' | 'vote' | 'reblog' | 'follow' | 'transfer' | 'delegation';
  actor: string;
  target_author: string;
  target_permlink: string;
  read: boolean;
  created_at: string;
}

export interface Community {
  id: number;
  name: string;
  title: string;
  about: string;
  lang: string;
  type_id: number;
  is_nsfw: boolean;
  subscribers: number;
  sum_pending: number;
  num_pending: number;
  num_authors: number;
  created_at: string;
  avatar_url: string;
  description: string;
  flag_text: string;
  settings: Record<string, unknown>;
  team: CommunityTeamMember[];
}

export interface CommunityTeamMember {
  name: string;
  role: 'owner' | 'admin' | 'mod' | 'member' | 'guest' | 'muted';
  title: string;
}

export interface CommunitySubscription {
  communityName: string;
  communityTitle: string;
  role: string;
  title: string;
}

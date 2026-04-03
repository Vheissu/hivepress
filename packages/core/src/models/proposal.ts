export interface Proposal {
  id: number;
  proposal_id: number;
  creator: string;
  receiver: string;
  start_date: string;
  end_date: string;
  daily_pay: string;
  subject: string;
  permlink: string;
  total_votes: string;
  status: 'active' | 'inactive' | 'expired' | 'votable';
}

export interface ProposalVote {
  id: number;
  voter: string;
  proposal_id: number;
}

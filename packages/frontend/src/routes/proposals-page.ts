interface Proposal {
  id: number;
  creator: string;
  subject: string;
  status: string;
  dailyPay: string;
  totalPay: string;
  startDate: string;
  endDate: string;
  totalVotes: string;
  isVoted: boolean;
}

export class ProposalsPage {
  isLoading: boolean = false;
  activeFilter: string = 'all';

  proposals: Proposal[] = [
    {
      id: 1,
      creator: 'blocktrades',
      subject: 'Core Blockchain Development',
      status: 'active',
      dailyPay: '500 HBD',
      totalPay: '182,500 HBD',
      startDate: 'Jan 1, 2024',
      endDate: 'Dec 31, 2024',
      totalVotes: '142.5M HP',
      isVoted: false,
    },
    {
      id: 2,
      creator: 'hiveio',
      subject: 'Infrastructure and API Node Maintenance',
      status: 'active',
      dailyPay: '300 HBD',
      totalPay: '109,500 HBD',
      startDate: 'Mar 1, 2024',
      endDate: 'Feb 28, 2025',
      totalVotes: '98.2M HP',
      isVoted: true,
    },
    {
      id: 3,
      creator: 'peakd',
      subject: 'PeakD Frontend Development',
      status: 'active',
      dailyPay: '200 HBD',
      totalPay: '73,000 HBD',
      startDate: 'Jun 1, 2024',
      endDate: 'May 31, 2025',
      totalVotes: '85.7M HP',
      isVoted: false,
    },
    {
      id: 4,
      creator: 'ecency',
      subject: 'Ecency Mobile & Web Development',
      status: 'active',
      dailyPay: '150 HBD',
      totalPay: '54,750 HBD',
      startDate: 'Apr 1, 2024',
      endDate: 'Mar 31, 2025',
      totalVotes: '72.1M HP',
      isVoted: false,
    },
  ];

  toggleVote(proposal: Proposal): void {
    proposal.isVoted = !proposal.isVoted;
  }

  setFilter(filter: string): void {
    this.activeFilter = filter;
  }

  get filteredProposals(): Proposal[] {
    if (this.activeFilter === 'all') return this.proposals;
    return this.proposals.filter(p => p.status === this.activeFilter);
  }
}

export default ProposalsPage;

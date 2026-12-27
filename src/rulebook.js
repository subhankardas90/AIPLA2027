export const RULEBOOK = {
  title: 'AIPLA 2027',
  subtitle: 'OFFICIAL AUCTION & CODE OF CONDUCT',
  description: 'Avengers Indian Premier League Auction',
  tagline: 'SEVEN FRANCHISES. ONE CHAMPION.',
  sections: [
    {
      title: 'Past Champions',
      type: 'table',
      headers: ['Year', 'Winning team', 'Franchise owner'],
      rows: [
        ['2022', "Sagar's Shaktiman XI", 'Krishna Sagar Subudhi'],
        ['2023', 'Sonu ke Side Effects (SSE)', 'Subhankar Das'],
        ['2024', 'Kings XI', 'Amrik Das'],
        ['2025', 'Sonu ke Side Effects (SSE)', 'Subhankar Das'],
        ['2026', 'Sandy Rajput Warriors', 'Chota Kunu']
      ]
    },
    {
      title: 'Participating Franchises',
      type: 'columns',
      columns: [
        { heading: 'Franchise owners', items: ['Chota kunu', 'Boni', 'Rahul', 'Sagar', 'Sonu', 'Lala', 'Kunu'] },
        { heading: 'Franchise / team names', items: ['Sandy Rajput Warriors', 'Royal Crows Bhubaneswar XI', 'Mohan Majhi XI', 'New Sagar Explorer', 'Sonu ke Side Effects', 'Bobal Toka Laloo', 'Maruti Strikers'] }
      ]
    },
    {
      title: 'Franchise Participation',
      type: 'paragraphs',
      items: [
        'Seven franchises participate. The participation fee is ₹1,000 per Franchise Owner (FO). The winning franchise receives the entire prize pool.',
        'Final team names must be submitted at least one day before the main auction. All FOs must attend the auction with a stable internet connection.'
      ]
    },
    {
      title: 'Main Auction & Purse',
      type: 'paragraphs',
      items: ['The main auction takes place before the IPL season. Each franchise starts with ₹68 crore. Retention deductions and player purchases are deducted from this purse. Spending beyond the available balance is not allowed.']
    },
    {
      title: 'Player Retention & RTM',
      type: 'table',
      intro: 'A franchise may retain up to two players. Retention cost and RTM entitlement are shown below:',
      headers: ['Retention', 'Purse deduction', 'RTM'],
      rows: [
        ['0 players', '₹0 Cr', '1'],
        ['1 capped player', '₹13 Cr', '1'],
        ['1 uncapped player', '₹4 Cr', '1'],
        ['2 capped players', '₹12 Cr + ₹9 Cr = ₹21 Cr', '0'],
        ['1 capped + 1 uncapped', '₹12 Cr + ₹4 Cr = ₹16 Cr', '0'],
        ['2 uncapped players', '₹4 Cr + ₹4 Cr = ₹8 Cr', '0']
      ],
      after: [
        'A maximum of one overseas player may be retained. Each franchise may use a maximum of one RTM card.',
        'Under RTM, the competing franchise may raise its final bid once. The original franchise may retain the player by matching the revised bid; otherwise, the player goes to the competing franchise at that price.'
      ]
    },
    {
      title: 'Team Composition',
      type: 'table',
      headers: ['Category', 'Minimum', 'Category', 'Minimum'],
      rows: [
        ['Batter (BA)', '3', 'Bowler (BO)', '3'],
        ['All-Rounder (AR)', '1', 'Wicketkeeper (WKB)', '1'],
        ['Uncapped (U)', '1', 'Maximum squad', '13']
      ],
      after: ['Maximum overseas players per franchise: 4. All squad limits and minimum category requirements must be met after the mini-auction.']
    },
    {
      title: 'Mini-Auction',
      type: 'numbered',
      items: [
        'The mini-auction takes place after all 10 actual IPL teams have completed their first two matches.',
        'Each franchise may replace up to three players. This is the only replacement window, including for injured or unavailable players.',
        'Released players return to the available pool. Mini-auction purse = unused main-auction purse + original purchase value of released players.',
        'Squad size, overseas limit and minimum category requirements continue to apply.'
      ]
    },
    {
      title: 'Points & Scoring',
      type: 'table',
      intro: 'Player statistics and base points are taken exclusively from the official IPL website and its applicable points system. AIPLA scoring starts only after the mini-auction. Points from the first two IPL matches do not count. Points earned before the mini-auction by released players are forfeited. Only the final squad earns AIPLA points.',
      headers: ['Event / designation', 'Multiplier'],
      rows: [
        ['Each wicket taken', '× official points allocated to a wicket'],
        ['Captain (C)', '2× total adjusted player points'],
        ['Vice-Captain (VC)', '1.5× total adjusted player points'],
        ['Impact Player (IP)', '']
      ],
      after: ['The × factor applies to wicket points only, not all points earned by a bowler. Captain, Vice-Captain and Impact Player multipliers apply to total adjusted player points and are cumulative wherever applicable.']
    },
    {
      title: 'Player Designations',
      type: 'paragraphs',
      items: ['Each franchise must declare one Captain, one Vice-Captain and one Impact Player within 24 hours after the mini-auction. No changes are allowed after the deadline.']
    },
    {
      title: 'Ownership & Conduct',
      type: 'paragraphs',
      items: ['Player transfers, exchanges and trades between AIPLA franchises are prohibited. Owners must show sportsmanship and respect. Abusive behaviour, personal attacks and deliberate auction manipulation are prohibited. All owners must follow these agreed rules and maintain fair competition.']
    }
  ],
  closing: ['AIPLA 2027 — LET THE BIDDING BEGIN!', 'May the best franchise win!']
};

/** Elders and staff, as listed on bridgechurch.app/about-us (December 2026). */
export interface Person {
  name: string;
  role: string;
  email: string;
  group: 'elder' | 'staff';
}

export const people: Person[] = [
  { name: 'Matt Davis', role: 'Elder', email: 'info@bridgechurch.app', group: 'elder' },
  { name: 'Evan Dailey', role: 'Elder', email: 'e.dailey@bridgechurch.app', group: 'elder' },
  { name: 'Chris Roberts', role: 'Elder', email: 'c.roberts@bridgechurch.app', group: 'elder' },
  { name: 'Ben Stratton', role: 'Elder', email: 'b.stratton@bridgechurch.app', group: 'elder' },
  { name: 'Hannah Wall', role: 'Director of Spiritual Formation & Care', email: 'h.wall@bridgechurch.app', group: 'staff' },
  { name: 'Daven Wall', role: 'Bridge Students Director & Interim Bridge Kids Coordinator', email: 'd.wall@bridgechurch.app', group: 'staff' },
  { name: 'Samantha Nottingham', role: 'Director of Finance & Operations', email: 's.nottingham@bridgechurch.app', group: 'staff' },
  { name: 'JD Bing', role: 'Director of Production', email: 'production@bridgechurch.app', group: 'staff' },
];

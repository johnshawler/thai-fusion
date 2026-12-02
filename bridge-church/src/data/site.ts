/**
 * Church details used across the page, the "next gathering" chip and search-engine data.
 * Everything here was taken from bridgechurch.app (December 2026).
 */
export const site = {
  name: 'Bridge Church',
  url: 'https://www.bridgechurch.app',
  description:
    'Bridge Church is a church in Scott Depot and Teays Valley, West Virginia. Join us Sundays at 10:30am as we practice the Way of Jesus together.',
  timezone: 'America/New_York',

  address: {
    street: '6496 Teays Valley Road',
    city: 'Scott Depot',
    region: 'WV',
    zip: '25560',
  },
  phone: '(304) 757-9166',
  phoneHref: 'tel:+13047579166',
  email: 'info@bridgechurch.app',
  officeHours: 'Monday–Thursday, 9am–5pm',

  /** Weekly rhythms. Days use JavaScript numbering: 0 = Sunday. Times are local (24h). */
  sunday: { day: 0, start: '10:30', end: '11:45', kidsCheckIn: '10:00' },
  students: { day: 3, start: '18:30', end: '20:00' },

  links: {
    watch: 'https://www.youtube.com/channel/UCJ8zo2PMH6IwNxaoNos4flQ',
    give: 'https://pushpay.com/g/bridgechurchwv',
    facebook: 'https://www.facebook.com/profile.php?id=100086616752346',
    instagram: 'https://www.instagram.com/bridgechurch_wv/',
    studentsInstagram: 'https://www.instagram.com/bridgestudentswv/',
    connectionCard: 'https://bridgechurchwv.ccbchurch.com/goto/forms/9/responses/new',
    weeklyEmails: 'https://mailchi.mp/3a3f213edfbf/sms-signup',
    communities: 'https://bridgechurchwv.ccbchurch.com/goto/forms/183/responses/new',
    serve: 'https://bridgechurchwv.ccbchurch.com/goto/forms/84/responses/new',
    neighborhoodStory: 'https://bridgechurchwv.ccbchurch.com/goto/forms/179/responses/new',
    jobs: 'https://www.bridgechurch.app/jobs',
    kidsDirectorApply: 'https://bridgechurchwv.ccbchurch.com/goto/forms/82/responses/new',
    parentCue: 'https://parentcue.org',
    directions:
      'https://www.google.com/maps/dir/?api=1&destination=6496+Teays+Valley+Road%2C+Scott+Depot%2C+WV+25560',
  },

  /** The family of ministries that share Bridge Church's 501(c)(3) board. */
  ministries: [
    { name: 'Camp Appalachia', kind: 'Camp', href: 'https://www.campappalachia.org' },
    { name: 'Cares Collective', kind: 'Community care', href: 'https://www.campappalachia.org/cares-collective' },
    { name: 'Teays Valley Christian School', kind: 'School', href: 'https://www.tvcswv.org' },
    { name: 'Teays Valley Child Development Center', kind: 'Early childhood', href: 'https://www.tvcdc.org' },
  ],
} as const;

export const addressLine = `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.zip}`;

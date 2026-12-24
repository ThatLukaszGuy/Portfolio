import React from 'react'
import { EMAIL, ETH_URL, FULL_NAME, FULL_NAME_PLAIN, GITHUB_URL, HANDLE, KNOWS_ABOUT, LINKEDIN_URL, SITE_DESCRIPTION, SITE_URL } from '../../const'

// What home tells search engines about whose site this is, in the form schema.org gives for it
// and Google documents for a profile page: the site and its name, and the person it is about,
// with the places the page links to. Nothing is shown; everything comes from const.ts.
const data = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', url: SITE_URL + '/', name: FULL_NAME, alternateName: [FULL_NAME_PLAIN, HANDLE] },
    {
      '@type': 'ProfilePage',
      url: SITE_URL + '/home',
      mainEntity: {
        '@type': 'Person',
        name: FULL_NAME,
        alternateName: [FULL_NAME_PLAIN, HANDLE],
        url: SITE_URL + '/home',
        email: 'mailto:' + EMAIL,
        description: SITE_DESCRIPTION,
        affiliation: { '@type': 'CollegeOrUniversity', name: 'ETH Zürich', url: ETH_URL },
        knowsAbout: KNOWS_ABOUT,
        sameAs: [GITHUB_URL, LINKEDIN_URL],
      },
    },
  ],
}

// (written as Next's guide on JSON-LD says, with "<" escaped so no text can close the script)
export const PersonData = () => (
  <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
)

// Everything that identifies you or points somewhere lives here.
// Change a value once and every page and component that uses it follows.

// who
export const HANDLE = 'ThatLukaszGuy'
export const EMAIL = 'ljakubowski@ethz.ch'
// The lines at the bottom left of the home scene. The second one is your status: change it by
// hand as your studies move on. A line break here is a line break on the page.
export const HOME_INTRO = `Hi! I'm Łukasz, a CS student at ETH Zürich
Currently in my 6th BSc semester and doing research :)`
// The text that stands beside the statue once it has moved aside.
export const HOME_ASIDE = "I’m interested in machine learning and through it complex systems, especially in biology and neuroscience. I also like building things with graphics, 3D and simulations."
// The texts in the box below the home scene, one for each of its headings, and its last line.
// In the last line the words "current projects" become the link to the projects page.
export const HOME_ABOUT = "I'm Łukasz, a CS student at ETH Zürich. My main interests are around machine learning research both in areas of security/interpretability as well as large scale applications in biology especially neuroscience."
export const HOME_AIMS = "I want to spend my Master's gaining hands-on experience in research in the above areas and explore them."
export const HOME_SO_FAR = "I worked professionally in software engineering roles whether it's building full stack applications, backend systems, model orchestration, internal tooling for organizations and others. I like to teach both as a private tutor or as a teaching assistant. I've also spent a lot of time in the Swiss entrepreneurial ecosystem and earned a lot of hands-on experience there."
export const HOME_OUTRO = 'You can check out my current projects (be it general projects or research) here or just contact me directly below :)'
// the line under the contacts; its words "look here" become the link to the page about this site
export const HOME_REMARK = "If you're more curious about this page itself you can also look here"

// where to find you
export const GITHUB_URL = 'https://github.com/ThatLukaszGuy'
export const LINKEDIN_URL = 'https://www.linkedin.com/in/%C5%82ukasz-jakubowski-compsci/'

// places your texts link to
export const ETH_URL = 'https://ethz.ch/en.html'
// (the two companies named on the legal page)
export const VERCEL_PRIVACY_URL = 'https://vercel.com/legal/privacy-notice'
export const GOOGLE_PRIVACY_URL = 'https://policies.google.com/privacy'
// (the Swiss laws named there, in English: data protection act and ordinance, telecommunications
// act, copyright act; and the license of this site's code)
export const DATA_PROTECTION_ACT_URL = 'https://www.fedlex.admin.ch/eli/cc/2022/491/en'
export const DATA_PROTECTION_ORDINANCE_URL = 'https://www.fedlex.admin.ch/eli/cc/2022/568/en'
export const TELECOMMUNICATIONS_ACT_URL = 'https://www.fedlex.admin.ch/eli/cc/1997/2187_2187_2187/en'
export const COPYRIGHT_ACT_URL = 'https://www.fedlex.admin.ch/eli/cc/1993/1798_1798_1798/en'
export const MIT_LICENSE_URL = 'https://opensource.org/license/mit'

// repositories
export const SITE_REPO_URL = 'https://github.com/ThatLukaszGuy/Portfolio'
export const GAME_OF_LIFE_REPO_URL = 'https://github.com/ThatLukaszGuy/Game-of-Life-3D'

// short texts that appear on more than one page
export const COPYRIGHT = '© 2026 ThatLukaszGuy'

// ---------------------------------------------------------------------------------------------
// How the site shows up in search results and when a link to it is sent: the title, the line
// under it and the picture of the preview card. components/Layout/siteMeta.ts turns this into the
// tags of every page; nothing else has to be touched.

// your name as it should be found; the second is the same name for people who type it without the Ł
export const FULL_NAME = 'Łukasz Jakubowski'
export const FULL_NAME_PLAIN = 'Lukasz Jakubowski'
// where the site lives (previews and search engines need full addresses)
export const SITE_URL = 'https://www.thatlukaszguy.dev'
// The title of home. In the browser tab every other page is called by its own word alone
// ("Projects", "Research", a project's name).
export const SITE_TITLE = `${FULL_NAME}`
// Only on link cards: what stands between a page's own title and your name ("Projects | Łukasz Jakubowski")
export const TITLE_JOIN = ' | '
// The line under the title, for home and for every page that has no line of its own in SHARE below.
// Other options: HOME_ABOUT; `I'm Łukasz, a CS student at ETH Zürich. ${HOME_ASIDE}`
export const SITE_DESCRIPTION = HOME_ASIDE
// what you work on, in your own words from the texts above (told to search engines on home, components/Layout/PersonData.tsx)
export const KNOWS_ABOUT = ['machine learning', 'interpretability', 'complex systems', 'biology', 'neuroscience', 'graphics', '3D', 'simulations']
// (search engines no longer read these; kept for the few tools that still do)
export const SITE_KEYWORDS = [FULL_NAME, FULL_NAME_PLAIN, HANDLE, 'ETH Zürich', 'computer science', 'machine learning', 'complex systems', 'neuroscience', 'graphics', 'simulations']
// The pages whose preview card is their own: its title, its own line if wanted, and its picture
// (a 1200 x 630 JPEG under public/share/; keep it under 300 kB, or WhatsApp leaves it out) with a
// few words saying what it shows. A link to any other page shows home's card: home's title, line
// and picture (the browser tab still shows that page's own name).
export const SHARE: { [page: string]: { title?: string, description?: string, image: string, imageAlt: string } } = {
  '/home': { image: '/share/home.jpg', imageAlt: 'A marble head in a pink and a blue spotlight, the word Welcome broken in two around it' },
  '/projects/all': { title: 'Projects', image: '/share/projects-all.jpg', imageAlt: 'Cells of the Game of Life glowing in blue, with the word Projects' },
  '/projects/research': { title: 'Research', image: '/share/research.jpg', imageAlt: 'Pink shapes growing in a reaction-diffusion simulation, with the word Research' },
}

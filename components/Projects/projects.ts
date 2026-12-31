import { GAME_OF_LIFE_REPO_URL, SITE_REPO_URL } from '../../const'

// The projects shown on the site. Each one has its own page under app/projects/<slug>/.
export type Project = {
  slug: string
  name: string
  summary: string
  // the short version, shown under the one line on the project's own page only (a line break
  // in it is a line break on the page); leave it out and the page has none
  tldr?: string
  github: string
  // what the button to the code says; without it: "View repo"
  repoLabel?: string
}

export const projects: Project[] = [
  {
    slug: 'game-of-life-3d',
    name: 'Game of Life 3D',
    summary: "Conway's Game of Life in 3D, rulesets from Carter Bays (1987), movable camera, Rust + Bevy.",
    tldr: 'A really cool, completely customizable Game of Life simulator, the highlight are probably the implemented semi stable structures along with the barriers and "parallel universes"',
    github: GAME_OF_LIFE_REPO_URL,
  },
  {
    slug: 'this-site',
    name: 'This site :)',
    summary: `Originally a classic portfolio website from 2022 with a lot of work put into it. With everything from design,
direction, modelling, animations and Blender work to programming`,
    tldr: `Originally meant as my project to wrap up webdev and portfolio website for freelance work, it has evolved considerably on the 3D and stylizing side while still keeping the same feel just being a bit more representative of my current goals
    
    PS: see /404 for an easter egg`,
    github: SITE_REPO_URL,
    repoLabel: 'View source code',
  },
]

export const getProject = (slug: string) => projects.find((project) => project.slug === slug)

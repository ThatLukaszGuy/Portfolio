import React from 'react'
import { Footer } from '../../../components/Layout/Footer'
import { Nav } from '../../../components/Layout/Nav'
import { pageMeta } from '../../../components/Layout/siteMeta'
import { Clip } from '../../../components/Projects/Clip'
import { Credits, ProjectPage, Text } from '../../../components/Projects/ProjectPage'
import { getProject } from '../../../components/Projects/projects'

const project = getProject('this-site')

export const viewport = {
  themeColor: '#000105',
}

export const metadata = pageMeta('/projects/this-site', project.name)

export default function thisSite() {
  return (
    <>
      <Nav />
      <ProjectPage project={project}>
        <Text>Originally this website was meant as a portfolio to collect both my software engineering projects as well as serve as reference for and during freelance work before starting university. (So around 2022)</Text>
        <Text>To this end I used it as a playground for testing and showcasing of different 3D Scenes and how to compose them all sensibly to have some balance between a cool &quot;wow&quot; effect but also good UX and readable things rather than just good presentation </Text>
        <Text>Till now the longest running version was this one: <br></br> Still at the very start of the ai-era the website is pretty much completely hand made from scratch</Text>
        <Clip file='v2-2025' label='2023 to 2025' />
        <Text>From the start the idea was to have a somewhat consistent artstyle but build upon it as my skill progresses. So from the earliest test deployment (below) with a low poly head and main idea for scene. This, along with a 2D project page was a starting point and foundation to come back to every few months or years </Text>
        <Clip file='v1-2022' label='2022' />
        <Credits />
      </ProjectPage>
      <Footer />
    </>
  )
}

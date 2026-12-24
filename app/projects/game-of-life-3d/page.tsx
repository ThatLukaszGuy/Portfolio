import React from 'react'
import { Footer } from '../../../components/Layout/Footer'
import { Nav } from '../../../components/Layout/Nav'
import { pageMeta } from '../../../components/Layout/siteMeta'
import { ProjectPage, Shot, Text } from '../../../components/Projects/ProjectPage'
import { getProject } from '../../../components/Projects/projects'

const project = getProject('game-of-life-3d')

export const viewport = {
  themeColor: '#000105',
}

export const metadata = pageMeta('/projects/game-of-life-3d', project.name)

export default function gameOfLife3d() {
  return (
    <>
      <Nav />
      <ProjectPage project={project}>
        <Text>A Simulation of Conway&apos;s Game of Life extrapolated to 3 Dimensions. Uses the bevy game engine to render both the ui and actual simulation. As there&apos;s no clearly defined ruleset for the 3d version, multiple ones are used and can be chosen, each displaying a different development, from randomly generated starting points. </Text>
        <Shot src='/images/game-of-life-3d/initial.jpg' width={2547} height={1432} alt='A cube of randomly placed coloured cells at generation 0' />
        <Shot src='/images/game-of-life-3d/balanced.jpg' width={2553} height={1434} alt='Scattered clusters of coloured cells at generation 7' />

        <Text>There exist also different starting rules with a predefined starting state/form to observe different shapes/results - which follow specific interesting patterns (intricate shapes, parallel simulations & more)</Text>
        <Shot src='/images/game-of-life-3d/barrier3.jpg' width={2547} height={1425} alt='A wall of cells seen from its side at generation 25' />
        <Text>The reference for implemented rules that end up dissolving into predictable or stable structures has been taken from the paper by Carter Bays &quot;Candidates for the game of life in three dimensions&quot; (1987)</Text>
        <Shot src='/images/game-of-life-3d/rule4555_stable.jpg' width={2529} height={1398} alt='A few small stable shapes of cells at generation 4' />
        
        <Text>The Project itself was a fun exploration of simulation and basic usage of Bevy. Its also nice to see how the experiments evolve over time while trying to find some ruleset that wont just converge to filling up the space in a few rounds but actually displays interesting behavior.</Text>
        
      </ProjectPage>
      <Footer />
    </>
  )
}

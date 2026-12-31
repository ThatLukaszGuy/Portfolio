"use client"

import React from 'react'
import { Box,Flex, Container ,Button } from '@chakra-ui/react'
import Link from 'next/link'
import { COPYRIGHT } from '../../const'

// Both links with a # lead to a place on a page. If that place is already in the address, the
// link by itself does nothing, so the page is moved there by hand.
const goTo = (id: string) => () => document.getElementById(id)?.scrollIntoView()

export const Footer = () => {

    return (

        <Box  bg={'customGray.600'}>
            <Container   maxW={'4xl'} py={8} color={'white'}>
                <Flex flexDirection={{ md: 'row', base: 'column' }} justify={{md: 'space-between', base: 'center'}} textAlign={'center'}>

                    {/* (the two outer parts are equally wide, so the middle one stays in the middle) */}
                    <Box flex={{ md: 1 }} textAlign={{ md: 'left' }}>
                        <Link href={'/legal'}><Button colorScheme={'null'} fontWeight={'400'} color='whiteAlpha.800' ><span className='pinkTS'>Legal &amp; Privacy</span></Button></Link>
                    </Box>


                    <Link href={'/legal#copyright'} onClick={goTo('copyright')}><Button colorScheme={'null'} fontWeight={'400'} color='whiteAlpha.800' ><span className='blueTS'>{COPYRIGHT}</span></Button></Link>
                    {/* straight to the credits of the 3D models */}
                    <Box flex={{ md: 1 }} textAlign={{ md: 'right' }}>
                        <Link href={'/projects/this-site#credits'} onClick={goTo('credits')}><Button colorScheme={'null'} fontWeight={'400'} color='whiteAlpha.800' ><span className='pinkTS'>Attributions</span></Button></Link>
                    </Box>

                </Flex>
            </Container>
        </Box>

  )
}

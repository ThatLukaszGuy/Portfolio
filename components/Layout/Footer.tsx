"use client"

import React from 'react'
import { Box,Flex, Container ,Button } from '@chakra-ui/react'
import Link from 'next/link'
import { COPYRIGHT, SITE_REPO_URL } from '../../const'

export const Footer = () => {

    return (

        <Box  bg={'customGray.600'}>
            <Container   maxW={'4xl'} py={8} color={'white'}>
                <Flex flexDirection={{ md: 'row', base: 'column' }} justify={{md: 'space-between', base: 'center'}} textAlign={'center'}>

                    {/* straight to the credits of the 3D models */}
                    <Link href={'/projects/this-site#credits'}><Button colorScheme={'null'} fontWeight={'400'} color='whiteAlpha.800' ><span className='pinkTS'>Attributions</span></Button></Link>


                    <Button as='div' cursor='default' colorScheme={'null'} fontWeight={'400'} color='whiteAlpha.800'><span className='blueTS'>{COPYRIGHT}</span></Button>
                    <Button colorScheme={'null'} fontWeight={'400'} color='whiteAlpha.800'  onClick={() => window.open(SITE_REPO_URL, '_blank')}><span className='pinkTS'>Source Code</span></Button>

                </Flex>
            </Container>
        </Box>

  )
}

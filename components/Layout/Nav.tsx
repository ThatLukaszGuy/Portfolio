"use client"
import React,{useState} from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Slide,useDisclosure } from '@chakra-ui/react'
import { HiOutlineMenu } from 'react-icons/hi'
import { GITHUB_URL, HANDLE } from '../../const'
import { leaveThroughScreen } from '../Projects/screenPassage'

export const Nav = () => {
  
  const [showMobileMenu, setShowMobileMenu] = useState(false)

  const { isOpen, onToggle } = useDisclosure()
  const pathname = usePathname()

  // On home, "Home" is a place on the page like "Contact": it goes back to the top. (By
  // itself a link to the address one is already at does nothing.)
  const backToTop = () => {
    if (window.location.pathname === '/home') window.scrollTo({ top: 0 })
  }

  let mobileNav;
  let mobileOverlay;

  if(showMobileMenu) {
    mobileNav = 
    <div className='mobileNav z-50 mobileNavMain h-screen w-[80vw] bg-gray-900   top-[0px] fixed'>
      
      <div className='flex h-screen items-center space-y-[30px] mt-[35vh] flex-col '>
        <Link href={'/home'} onClick={() => { backToTop(); setShowMobileMenu(false) }} className='text-white z-50 hover:text-gray-200 pinkTS'>  Home</Link>

        <Link href={'/projects'} onClick={(event) => { leaveThroughScreen(event, pathname); setShowMobileMenu(false) }} className='text-white z-50 hover:text-gray-200 pinkTS'>  Projects</Link>

        <Link href={'/home#contact'} onClick={() => setShowMobileMenu(false)} className='text-white z-50 hover:text-gray-200 pinkTS'>  Contact</Link>
      </div>
    
    </div>

    mobileOverlay =
    <div 
    onClick={() => setShowMobileMenu(false) }
    className='mobileNav custom-bg-overlay fixed top-0 w-screen h-screen z-50'>
    </div>
  }

  
  return (
    <div>
        <ul>
          <li>
            <a rel='noreferrer' href={GITHUB_URL} target={'_blank'} className='a z-50 fixed top-left sm:top-[30px]  l-git text-white hover:text-gray-200'>{'@' + HANDLE}</a>
          </li>
        </ul>
          
        
        <div className='nav'>
          <ul className=''>

            <li>
              <Link href={'/home'} onClick={backToTop} className=' fixed z-50 hover:text-gray-200 top-right l2  right-[189px]  text-white'>Home</Link>
            </li>

            <li>

              {/* (on a page behind one of the alley's monitors it leads out through that screen, screenPassage.ts) */}
              <Link href={'/projects'} onClick={(event) => leaveThroughScreen(event, pathname)} className=' fixed z-50 hover:text-gray-200 top-right l3 right-[124px] text-white'>Projects</Link>
            </li>
              
            <li>
              <Link href={'/home#contact'} className=' fixed z-50 hover:text-gray-200 top-right l4 right-[60px] text-white'>Contact</Link>
            </li>


          </ul>

        </div>

      <div >
      
      
      <div 
      className="burger-menu nav-icon fixed hover:text-gray-200 "  
      onClick={() => setShowMobileMenu(!showMobileMenu)}>
        <span className={showMobileMenu ? 'bar1-rot bar1' : 'bar1'} ></span>
        <span className={showMobileMenu ? 'bar2-rot bar2' : 'bar2'}></span>
        <span className={showMobileMenu ? 'bar3-rot bar3' : 'bar3'}></span>
      </div>
          

          
          {mobileOverlay}
          {mobileNav}

        </div>
    </div>
  )
}

import '../../styles/globals.css'
import { Landing } from "../../components/Landing/Landing";
import { Footer } from "../../components/Layout/Footer";
import { PersonData } from '../../components/Layout/PersonData'
import { pageMeta } from '../../components/Layout/siteMeta'

  export const viewport = {
    themeColor: '#0f0f0f',
  }
  
 
  export const metadata = pageMeta('/home')

export default function Home() {
    return (
      <>

        <PersonData />
        <Landing />
        <Footer />
      </>
    )
  }
  
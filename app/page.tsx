import { Loader } from "../components/Layout/Loader"
import { pageMeta } from '../components/Layout/siteMeta'

export const viewport = {
  themeColor: '#0f0f0f',
}

 
// (this address is sent on to /home, next.config.js)
export const metadata = pageMeta('/home')
export default function Page() {
    return <Loader />
  }
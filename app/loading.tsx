import { Loader } from "../components/Layout/Loader"
import { siteMeta } from '../components/Layout/siteMeta'

export const viewport = {
  themeColor:  '#2f3136',
}
 

export const metadata = {
  title: 'Loading...',
  ...siteMeta
}

export default function Page() {
    return <Loader />
  }
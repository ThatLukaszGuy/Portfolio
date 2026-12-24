// 1. Import `extendTheme`
import { extendTheme } from "@chakra-ui/react"

// the text font of the whole site, loaded in app/layout.tsx, and what is used until it has arrived
const textFont = 'var(--font-text), -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'

// 2. Call `extendTheme` and pass your custom values
export const theme = extendTheme({
  fonts: {
    body: textFont,
    heading: textFont,
  },
  // The page behind everything is black, like the scenes. It shows where a phone lets a page
  // be pulled past its top or bottom edge, and behind the phone's browser bars. (Without this
  // the library paints it white, whatever styles/globals.css says.)
  styles: {
    global: {
      body: { bg: 'black' },
    },
  },
  components: {
    Button: {
        variants: {
            outline: {
                _hover: {
                    bg: "#36393f" 

                }
            }
        }
    }
  },
  colors: {
    tailwindPink: {
      100: "#9d174d",
      200: "#ec4899",
      300: "#db2777",
      400: "#be185d",
      500: "#9d174d",
      600: "#831843",
      700:"#831843",
      800:"#FFFFFF",

    },
    customBlue: {
        500: "#0c8cbf",
        600: "#0c8cbf",
        700: "#0c7ca8"
    },
    customGray: {
      600: "#4f545c",
      700: "#36393f",
      800: '#2f3136',
      900: "#202225"
    }
  },
})



import { SafeAreaProvider } from "react-native-safe-area-context"
import { ThemeProvider, useTheme } from "./src/context/ThemeContext"
import MainTabs from './src/navigation/MainTabs'


export default function App() {
  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <MainTabs />
      </SafeAreaProvider>
    </ThemeProvider>
  )
}

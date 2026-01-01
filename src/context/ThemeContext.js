"use client"

import { createContext, useState, useContext, useEffect } from "react"
import { useColorScheme } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"

const ThemeContext = createContext()

export const ThemeProvider = ({ children }) => {
  const deviceTheme = useColorScheme()
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Load saved theme preference
  useEffect(() => {
    const loadThemePreference = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem("themePreference")

        if (savedTheme !== null) {
          setIsDarkMode(savedTheme === "dark")
        } else {
          // If no saved preference, use device theme
          setIsDarkMode(deviceTheme === "dark")
        }
      } catch (error) {
        console.error("Error loading theme preference:", error)
        // Default to device theme if there's an error
        setIsDarkMode(deviceTheme === "dark")
      } finally {
        setIsLoading(false)
      }
    }

    loadThemePreference()
  }, [deviceTheme])

  // Save theme preference when it changes
  useEffect(() => {
    if (!isLoading) {
      const saveThemePreference = async () => {
        try {
          await AsyncStorage.setItem("themePreference", isDarkMode ? "dark" : "light")
        } catch (error) {
          console.error("Error saving theme preference:", error)
        }
      }

      saveThemePreference()
    }
  }, [isDarkMode, isLoading])

  const toggleTheme = () => {
    setIsDarkMode((prevMode) => !prevMode)
  }

  return <ThemeContext.Provider value={{ isDarkMode, toggleTheme, isLoading }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)


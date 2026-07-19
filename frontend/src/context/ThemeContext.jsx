import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('app-theme');
    return savedTheme || 'clinical-dark';
  });

  useEffect(() => {
    localStorage.setItem('app-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    
    // Also toggle a general .dark class on html for tailwind's dark: modifier compatibility
    if (theme.includes('dark')) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Helper to toggle between light/dark for the current base theme
  const toggleLightDarkMode = () => {
    setTheme((prev) => {
      const isDark = prev.includes('dark');
      const baseTheme = prev.replace('-dark', '').replace('-light', '');
      return `${baseTheme}-${isDark ? 'light' : 'dark'}`;
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleLightDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

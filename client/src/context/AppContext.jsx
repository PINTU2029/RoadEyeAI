import React, { createContext, useContext, useState } from "react";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [hasSeenSplash, setHasSeenSplash] = useState(false);

  return (
    <AppContext.Provider value={{ hasSeenSplash, setHasSeenSplash }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
}

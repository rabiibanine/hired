import { createContext, useContext } from "react";

// The context object lives here, not in AuthContext.jsx, because React fast refresh
// needs .jsx component files to export only components.
export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}

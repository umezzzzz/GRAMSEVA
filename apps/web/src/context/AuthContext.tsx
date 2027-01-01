import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getToken, User } from "../api/client";
import { Language, translations } from "../i18n/translations";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: typeof translations.en;
  loginWithToken: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("gramseva_lang");
    return saved === "kn" ? "kn" : "en";
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("gramseva_lang", lang);
    document.documentElement.lang = lang;
  };

  const refreshUser = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiRequest<{ user: User }>("/api/v1/auth/me");
      setUser(res.user);
    } catch {
      localStorage.removeItem("gramseva_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const loginWithToken = (token: string, userData: User) => {
    localStorage.setItem("gramseva_token", token);
    setUser(userData);
  };

  const logout = () => {
    apiRequest("/api/v1/auth/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem("gramseva_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        language,
        setLanguage,
        t: translations[language],
        loginWithToken,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

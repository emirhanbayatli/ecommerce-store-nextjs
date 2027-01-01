"use client";
import { auth } from "@/utils/firebase";
import { onIdTokenChanged, signOut } from "firebase/auth";
import {
  useContext,
  useState,
  createContext,
  ReactNode,
  Dispatch,
  SetStateAction,
  useEffect,
} from "react";
import { toast } from "sonner";

type User = { email: string | null; id: string | null } | null;
interface AuthContextType {
  user: User;
  loading: boolean;
  logout(): Promise<void>;
}
export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  logout: async () => {},
});
const AuthDispatchContext = createContext<Dispatch<SetStateAction<User>>>(
  () => {},
);

export async function syncServerSessionCookie(idToken: string | null) {
  try {
    if (idToken) {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
    } else {
      await fetch("/api/auth/session", { method: "DELETE" });
    }
  } catch (error) {
    console.error("Failed to sync session cookie:", error);
  }
}

export const AuthContextProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const currentUser = { email: firebaseUser.email, id: firebaseUser.uid };
        setUser(currentUser);
        if (typeof firebaseUser.getIdToken === "function") {
          const token = await firebaseUser.getIdToken();
          await syncServerSessionCookie(token);
        }
      } else {
        setUser(null);
        await syncServerSessionCookie(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function logout() {
    try {
      await signOut(auth);
      await syncServerSessionCookie(null);
      localStorage.removeItem("user");
      setUser(null);
      toast.success("Logout successfully");
    } catch (error) {
      toast.error("Error logging out");
      console.error(error);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, logout }}>
      <AuthDispatchContext.Provider value={setUser}>
        {children}
      </AuthDispatchContext.Provider>
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => useContext(AuthContext);
export const useAuthDispatchContext = () => useContext(AuthDispatchContext);

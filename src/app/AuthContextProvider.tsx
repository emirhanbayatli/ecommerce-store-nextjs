"use client";
import { auth, db } from "@/utils/firebase";
import { onIdTokenChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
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
import { logger } from "@/utils/logger";

export interface AuthUser {
  email: string | null;
  id: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  phone?: string | null;
}

type User = AuthUser | null;

interface AuthContextType {
  user: User;
  role: string | null;
  loading: boolean;
  logout(): Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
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
    logger.warn("AuthContext", "Failed to sync session cookie", error);
  }
}

export const AuthContextProvider = ({
  children,
  initialUser = null,
  initialRole = null,
}: {
  children: ReactNode;
  initialUser?: AuthUser | null;
  initialRole?: string | null;
}) => {
  const [user, setUser] = useState<User>(initialUser);
  const [role, setRole] = useState<string | null>(initialRole);
  const [loading, setLoading] = useState(!initialUser);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let firstName: string | null = null;
        let lastName: string | null = null;
        let fullName: string | null = firebaseUser.displayName ?? null;
        let phone: string | null = null;
        let nextRole: string | null = null;

        try {
          const snap = await getDoc(doc(db, "users", firebaseUser.uid));
          if (snap.exists()) {
            const data = snap.data() ?? {};
            firstName =
              typeof data.firstName === "string" ? data.firstName : null;
            lastName = typeof data.lastName === "string" ? data.lastName : null;
            const combined = [firstName, lastName].filter(Boolean).join(" ");
            fullName =
              typeof data.fullName === "string" && data.fullName.trim()
                ? data.fullName.trim()
                : combined || firebaseUser.displayName || null;
            phone = typeof data.phone === "string" ? data.phone : null;
            nextRole = String(data.role ?? "user");
          } else {
            nextRole = "user";
          }
        } catch (error) {
          logger.warn("AuthContext", "Failed to load user profile", error);
          nextRole = null;
        }

        setUser({
          email: firebaseUser.email,
          id: firebaseUser.uid,
          firstName,
          lastName,
          fullName,
          phone,
        });
        setRole(nextRole);

        if (typeof firebaseUser.getIdToken === "function") {
          const token = await firebaseUser.getIdToken();
          await syncServerSessionCookie(token);
        }
      } else {
        setUser(null);
        setRole(null);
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
      setRole(null);
      toast.success("Logout successfully");
    } catch (error) {
      toast.error("Error logging out");
      logger.error("AuthContext", "Error logging out", error);
    }
  }

  return (
    <AuthContext.Provider value={{ user, role, loading, logout }}>
      <AuthDispatchContext.Provider value={setUser}>
        {children}
      </AuthDispatchContext.Provider>
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => useContext(AuthContext);
export const useAuthDispatchContext = () => useContext(AuthDispatchContext);

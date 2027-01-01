"use client";
import { useAuthContext } from "../AuthContextProvider";

export default function User() {
  const { user } = useAuthContext();
  const userName = user?.email?.split("@")[0];

  return <div>{user !== null ? <>Welcome {userName}</> : <>Welcome</>}</div>;
}

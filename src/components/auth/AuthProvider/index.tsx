"use client";

import { useEffect } from "react";
import { useSetRecoilState } from "recoil";
import { authUserAtom, authLoadingAtom } from "@/store/atoms/authAtom";
import { userProfileAtom } from "@/store/atoms/userAtom";
import type { User } from "@supabase/supabase-js";

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const setAuthUser = useSetRecoilState(authUserAtom);
  const setAuthLoading = useSetRecoilState(authLoadingAtom);
  const setUserProfile = useSetRecoilState(userProfileAtom);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) {
          setAuthUser(data.user as User);
          setUserProfile(data.profile);
        }
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, [setAuthUser, setAuthLoading, setUserProfile]);

  return <>{children}</>;
}

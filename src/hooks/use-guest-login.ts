import { useNavigate } from "react-router-dom";
import { useSetAtom } from "jotai";
import { useApi } from "@/hooks/use-api";
import { setAuthTokens } from "@/lib/auth";
import { HOME_PATH } from "@/lib/constants";
import type { AuthData, IApi } from "@/lib/types";
import { urls } from "@/lib/urls";
import { authTokenAtom } from "@/store/auth";
import { profileAtom } from "@/store/profile";

export function useGuestLogin() {
  const navigate = useNavigate();
  const setAuthToken = useSetAtom(authTokenAtom);
  const setProfile = useSetAtom(profileAtom);

  const { mutate, isPending, error } = useApi<IApi<AuthData>, void>({
    url: urls.Guest,
    method: "POST",
  });

  const loginAsGuest = () => {
    mutate(undefined, {
      onSuccess: (res) => {
        setAuthTokens({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          expiresAt: res.data.expiresAt,
        });
        setAuthToken(res.data.accessToken);
        setProfile({ isGuest: true });
        navigate(HOME_PATH);
      },
    });
  };

  return { loginAsGuest, isPending, error };
}

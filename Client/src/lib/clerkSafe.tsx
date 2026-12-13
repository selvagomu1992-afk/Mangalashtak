import React, { createContext, useContext } from 'react';
import {
  ClerkProvider,
  UserButton,
  useAuth,
  useClerk,
  useUser,
} from '@clerk/react';

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim() || '';

export const isClerkConfigured = Boolean(CLERK_PUBLISHABLE_KEY);

interface AppAuthState {
  isClerkConfigured: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  userFullName: string | null;
  userEmail: string | null;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AppAuthContext = createContext<AppAuthState>({
  isClerkConfigured: false,
  isLoaded: true,
  isSignedIn: false,
  userId: null,
  userFullName: null,
  userEmail: null,
  getToken: async () => null,
  signOut: async () => undefined,
});

function ClerkBridge({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();

  return (
    <AppAuthContext.Provider
      value={{
        isClerkConfigured: true,
        isLoaded,
        isSignedIn: Boolean(isSignedIn),
        userId: userId || null,
        userFullName: user?.fullName || null,
        userEmail: user?.primaryEmailAddress?.emailAddress || null,
        getToken: async () => {
          try {
            return await getToken();
          } catch {
            return null;
          }
        },
        signOut: async () => {
          await signOut({ redirectUrl: '/' });
        },
      }}
    >
      {children}
    </AppAuthContext.Provider>
  );
}

export function AppAuthProvider({ children }: { children: React.ReactNode }) {
  if (!isClerkConfigured) {
    return (
      <AppAuthContext.Provider
        value={{
          isClerkConfigured: false,
          isLoaded: true,
          isSignedIn: false,
          userId: null,
          userFullName: null,
          userEmail: null,
          getToken: async () => null,
          signOut: async () => undefined,
        }}
      >
        {children}
      </AppAuthContext.Provider>
    );
  }

  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
      <ClerkBridge>{children}</ClerkBridge>
    </ClerkProvider>
  );
}

export function useAppAuth() {
  return useContext(AppAuthContext);
}

export function SafeUserButton() {
  if (!isClerkConfigured) return null;
  return (
    <UserButton
      appearance={{
        elements: {
          avatarBox: 'w-9 h-9 ring-2 ring-[#D97706]/40',
        },
      }}
    />
  );
}

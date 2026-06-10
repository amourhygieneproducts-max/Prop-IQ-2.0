'use client';

import { initializeFirebase } from '@/firebase';
import { FirebaseProvider } from '@/firebase/provider';
import type { PropsWithChildren } from 'react';

const { app, auth, firestore } = initializeFirebase();

export function FirebaseClientProvider({ children }: PropsWithChildren) {
  return (
    <FirebaseProvider app={app} auth={auth} firestore={firestore}>
      {children}
    </FirebaseProvider>
  );
}

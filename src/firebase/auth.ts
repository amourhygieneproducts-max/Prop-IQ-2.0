
'use client';

import {
  type Auth,
  signInWithEmailAndPassword as firebaseSignInWithEmailAndPassword,
  createUserWithEmailAndPassword as firebaseCreateUserWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';

export async function signInWithEmailAndPassword(
  auth: Auth,
  email: string,
  password: string
) {
  try {
    const result = await firebaseSignInWithEmailAndPassword(
      auth,
      email,
      password
    );
    return { success: true, user: result.user };
  } catch (error: any) {
    console.error("Error signing in:", error);
    return { success: false, error: error.message };
  }
}

export async function createUserWithEmailAndPassword(
  auth: Auth,
  email: string,
  password: string
) {
  try {
    const result = await firebaseCreateUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    return { success: true, user: result.user };
  } catch (error: any) {
    console.error("Error creating user:", error);
    return { success: false, error: error.message };
  }
}

export async function signOut(auth: Auth) {
  try {
    await firebaseSignOut(auth);
    return { success: true };
  } catch (error: any) {
    console.error("Error signing out:", error);
    return { success: false, error: error.message };
  }
}

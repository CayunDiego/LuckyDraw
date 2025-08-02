
"use client";

import { useContext } from 'react';
import { AuthContext } from '@/components/auth/AuthProvider';

export function useFirebaseAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useFirebaseAuth must be used within an AuthProvider');
  }
  // Now includes firebaseAvailable
  return context; 
}

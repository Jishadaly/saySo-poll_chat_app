"use client";

import React, { useEffect } from 'react';
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import axios from 'axios';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { SaysoLoader } from '@/components/SaysoLoader';

export default function Page() {
  const { getUser, isAuthenticated } = useKindeBrowserClient();
  const user = getUser();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) return;

    const user = getUser();
    if (!user?.email) return;

    let cancelled = false;

    const storeUser = async () => {
      try {
        await axios.post('/api/user', {
          email: user.email,
          name: user.given_name,
          picture: user.picture,
        });
        if (!cancelled) {
          toast.success(`${user.given_name ?? 'You'} logged in`);
          router.replace('/dashboard');
        }
      } catch {
        if (!cancelled) {
          toast.error('Could not sync your profile, continuing to dashboard');
          router.replace('/dashboard');
        }
      }
    };

    storeUser();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, getUser, router]);


  return <SaysoLoader message="Setting up your Sayso account…" />;
}



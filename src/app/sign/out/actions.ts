'use server';

import { cookies } from 'next/headers';

export async function signOutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set('mock-auth', '', {
    path: '/',
    maxAge: 0,
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  });
}

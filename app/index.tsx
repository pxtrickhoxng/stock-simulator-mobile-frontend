import { SignedIn, SignedOut } from '@clerk/clerk-expo';
import { Redirect } from 'expo-router';

export default function Index() {
  return (
    <>
      <SignedIn>
        <Redirect href='/(tabs)/home' />
      </SignedIn>

      <SignedOut>
        <Redirect href='/welcome' />
      </SignedOut>
    </>
  );
}

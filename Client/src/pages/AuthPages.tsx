import { SignIn, SignUp } from '@clerk/react';
import { isClerkConfigured } from '../lib/clerkSafe';
import ClerkAuthNotice from '../components/ClerkAuthNotice';

export function SignInPage() {
  if (!isClerkConfigured) {
    return <ClerkAuthNotice title="Clerk Login Setup Required" />;
  }

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="text-center mb-6">
        <p className="font-marathi text-xs font-semibold text-[#B45309]">
          मंगलाष्टक विवाह मंच
        </p>
        <h1 className="font-display text-3xl font-bold text-[#7A1C24] mt-1">
          Welcome Back
        </h1>
        <p className="text-sm text-[#6E6058] mt-1">
          Sign in with Clerk to explore Maharashtra profiles
        </p>
      </div>
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
    </div>
  );
}

export function SignUpPage() {
  if (!isClerkConfigured) {
    return <ClerkAuthNotice title="Clerk Registration Setup Required" />;
  }

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="text-center mb-6">
        <p className="font-marathi text-xs font-semibold text-[#B45309]">
          शुभमंगल सावधान
        </p>
        <h1 className="font-display text-3xl font-bold text-[#7A1C24] mt-1">
          Create Your Family Account
        </h1>
        <p className="text-sm text-[#6E6058] mt-1">
          Join Maharashtra&apos;s trusted matrimony community via Clerk
        </p>
      </div>
      <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
    </div>
  );
}

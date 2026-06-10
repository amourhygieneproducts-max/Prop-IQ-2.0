'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { firebaseConfig } from '@/firebase/config';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from '@/firebase/auth';
import { useAuth } from '@/firebase';
import { Logo } from '@/components/logo';

const formSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email.' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters.' }),
  inviteCode: z.string().optional(),
});

type LoginFormValues = z.infer<typeof formSchema>;

export default function LoginPage() {
  const [formType, setFormType] = useState<'signin' | 'signup'>('signin');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const auth = useAuth();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
      inviteCode: '',
    },
  });

  const isFirebaseConfigured = firebaseConfig.apiKey !== 'YOUR_API_KEY';

  const onSubmit = async (values: LoginFormValues) => {
    setError(null);
    if (!isFirebaseConfigured || !auth) {
      setError("Firebase is not configured. Please add your Firebase project configuration to 'src/firebase/config.ts'.");
      return;
    }

    startTransition(async () => {
      let result;
      if (formType === 'signup') {
        if (values.inviteCode !== 'ESTATE_ADMIN') {
          setError('The invite code is not valid. Please check and try again.');
          form.control.setError('inviteCode', {type: 'manual', message: 'Invalid invite code.'});
          return;
        }
        result = await createUserWithEmailAndPassword(auth, values.email, values.password);
      } else {
        result = await signInWithEmailAndPassword(auth, values.email, values.password);
      }

      if (result.success) {
        toast({
          title: formType === 'signup' ? 'Account created!' : 'Signed in successfully!',
          description: formType === 'signup' ? 'You have been successfully signed in.' : undefined,
        });
        router.push('/');
      } else {
        let friendlyError = 'An unknown error occurred.';
        if (result.error) {
            if (result.error.includes('auth/invalid-credential') || result.error.includes('auth/user-not-found') || result.error.includes('auth/wrong-password')) {
                friendlyError = "Invalid email or password. Please try again.";
            } else if (result.error.includes('auth/email-already-in-use')) {
                friendlyError = "An account with this email address already exists.";
            } else if (result.error.includes('auth/api-key-not-valid')) {
                friendlyError = "Firebase configuration error: The provided API key is not valid.";
            } else {
                friendlyError = result.error;
            }
        }
        setError(friendlyError);
      }
    });
  };

  const description = formType === 'signin' ? 'Enter your credentials to access your account.' : 'Enter your details and invite code to create an account.';

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <Logo width={100} height={100} />
          </div>
          <CardTitle className="text-2xl">PropIQ</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>{formType === 'signin' ? 'Sign-in Failed' : 'Sign-up Failed'}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
               {!isFirebaseConfigured && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Configuration Error</AlertTitle>
                  <AlertDescription>
                    Firebase is not configured. Please add your project configuration to &apos;src/firebase/config.ts&apos; to enable login.
                  </AlertDescription>
                </Alert>
              )}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="john.doe@example.com"
                        {...field}
                        disabled={!isFirebaseConfigured}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} disabled={!isFirebaseConfigured} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {formType === 'signup' && (
                <FormField
                  control={form.control}
                  name="inviteCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invite Code</FormLabel>
                      <FormControl>
                        <Input type="text" placeholder="Your invite code" {...field} disabled={!isFirebaseConfigured}/>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </CardContent>
            <CardFooter className="flex-col gap-4">
              <Button type="submit" className="w-full" disabled={isPending || !isFirebaseConfigured}>
                {isPending ? 'Processing...' : (formType === 'signin' ? 'Sign In' : 'Sign Up')}
              </Button>
               <p className="text-center text-sm text-muted-foreground">
                {formType === 'signin' ? "Don&apos;t have an account?" : "Already have an account?"}{' '}
                <Button
                  variant="link"
                  type="button"
                  onClick={() => {
                    setFormType(formType === 'signin' ? 'signup' : 'signin');
                    setError(null);
                    form.reset();
                  }}
                  className="p-0 h-auto"
                  disabled={!isFirebaseConfigured}
                >
                  {formType === 'signin' ? 'Sign up' : 'Sign in'}
                </Button>
              </p>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}

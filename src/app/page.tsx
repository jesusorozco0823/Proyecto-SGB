
"use client";

import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { Loader2, LogIn } from 'lucide-react';
import { MfaPrompt } from '@/components/auth/mfa-prompt';
import { RecoverPassword } from '@/components/auth/recover-password';
import { RecoveryCodes } from '@/components/auth/recovery-codes';


export default function AuthPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  
  // Login states
  const [documentLogin, setDocumentLogin] = useState('');
  const [passwordLogin, setPasswordLogin] = useState('password');

  // Signup states
  const [nameSignup, setNameSignup] = useState('');
  const [documentSignup, setDocumentSignup] = useState('');
  const [phoneSignup, setPhoneSignup] = useState('');
  const [passwordSignup, setPasswordSignup] = useState('');
  const [notice, setNotice] = useState('');
  const [panel, setPanel] = useState<
    | { kind: 'auth' }
    | { kind: 'mfa'; challenge: string; otpauthUrl: string | null; setup: boolean }
    | { kind: 'recover' }
    | { kind: 'codes'; codes: string[]; next: 'dashboard' | 'auth' }
  >({ kind: 'auth' });

  useEffect(() => {
    const raw = sessionStorage.getItem('sgb-recovery-codes');
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { codes?: string[]; next?: 'dashboard' | 'auth' };
      if (saved.codes && saved.codes.length > 0 && (saved.next === 'dashboard' || saved.next === 'auth')) {
        setPanel({ kind: 'codes', codes: saved.codes, next: saved.next });
      }
    } catch {
      sessionStorage.removeItem('sgb-recovery-codes');
    }
  }, []);

  const showCodes = (codes: string[], next: 'dashboard' | 'auth') => {
    sessionStorage.setItem('sgb-recovery-codes', JSON.stringify({ codes, next }));
    setPanel({ kind: 'codes', codes, next });
  };

  const finishCodes = () => {
    sessionStorage.removeItem('sgb-recovery-codes');
  };

  const handleAuth = async (documentNumber: string) => {
    setIsLoading(true);
    try {
      const result = await apiClient.post<{ mfa?: string; challenge?: string; otpauthUrl?: string | null }>('/api/v1/auth/login', { documentNumber, password: passwordLogin });
      if (result.mfa && result.challenge) {
        setPanel({ kind: 'mfa', challenge: result.challenge, otpauthUrl: result.otpauthUrl ?? null, setup: result.mfa === 'mfa_setup' });
        setIsLoading(false);
        return;
      }
      router.push('/dashboard');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
      setIsLoading(false);
    }
  };

  const handleRegistration = async () => {
    if (!nameSignup || !documentSignup || !phoneSignup || !passwordSignup) {
      alert('Por favor, completa todos los campos.');
      return;
    }

    setIsLoading(true);
    try {
      await apiClient.post('/api/v1/auth/register', {
        displayName: nameSignup,
        documentNumber: documentSignup,
        phone: phoneSignup,
        password: passwordSignup,
      });
      setNotice('Si los datos son válidos, ya puedes iniciar sesión con tu documento.');
      setIsLoading(false);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'No se pudo crear la cuenta.');
      setIsLoading(false);
    }
  };
  
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
            <h1 className="text-3xl font-headline font-bold text-primary sm:text-4xl">SalonFlow</h1>
            <p className="text-muted-foreground mt-2">El sistema de gestión premier para barberías modernas.</p>
        </div>
        {notice && <p className="mb-4 text-center text-sm text-muted-foreground">{notice}</p>}
        {panel.kind === 'mfa' ? (
          <MfaPrompt
            challenge={panel.challenge}
            setup={panel.setup}
            otpauthUrl={panel.otpauthUrl}
            onCancel={() => setPanel({ kind: 'auth' })}
            onSuccess={(recoveryCodes) => {
              if (recoveryCodes && recoveryCodes.length > 0) {
                showCodes(recoveryCodes, 'dashboard');
                return;
              }
              router.push('/dashboard');
            }}
          />
        ) : panel.kind === 'recover' ? (
          <RecoverPassword
            onCancel={() => setPanel({ kind: 'auth' })}
            onDone={() => {
              setNotice('Contraseña actualizada. Entra con la nueva.');
              setPanel({ kind: 'auth' });
            }}
            onCodes={(codes) => showCodes(codes, 'auth')}
          />
        ) : panel.kind === 'codes' ? (
          <RecoveryCodes
            codes={panel.codes}
            description={panel.next === 'dashboard'
              ? 'Son la otra forma de pasar el segundo factor si no tienes la aplicación. Cada uno sirve una sola vez.'
              : 'La contraseña ya quedó actualizada. Guarda estos códigos: sirven para entrar si no tienes la aplicación.'}
            action={panel.next === 'dashboard' ? 'Ya los guardé, entrar' : 'Ya los guardé, volver a entrar'}
            onContinue={() => {
              const next = panel.next;
              finishCodes();
              if (next === 'dashboard') {
                router.push('/dashboard');
                return;
              }
              setNotice('Contraseña actualizada. Entra con la nueva.');
              setPanel({ kind: 'auth' });
            }}
          />
        ) : (
        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Iniciar Sesión</TabsTrigger>
            <TabsTrigger value="signup">Registrarse</TabsTrigger>
          </TabsList>
          <TabsContent value="login">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleAuth(documentLogin);
              }}
            >
            <Card>
              <CardHeader>
                <CardTitle>Bienvenido de Nuevo</CardTitle>
                <CardDescription>
                  Ingresa tu documento para acceder a tu panel.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="document-login">Número de Documento</Label>
                  <Input 
                    id="document-login" 
                    type="text" 
                    placeholder="Ej: 00000000" 
                    value={documentLogin}
                    onChange={(e) => setDocumentLogin(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-login">Contraseña</Label>
                  <Input 
                    id="password-login" 
                    type="password" 
                    value={passwordLogin}
                    onChange={(e) => setPasswordLogin(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="button" variant="link" className="h-auto px-0" onClick={() => setPanel({ kind: 'recover' })}>
                    ¿Olvidaste tu contraseña?
                  </Button>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                 <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Ingresar
                 </Button>
                 <p className="text-xs text-muted-foreground text-center">O</p>
                <Button type="button" variant="outline" className="w-full" disabled>
                  <LogIn className="mr-2 h-4 w-4" />
                  Iniciar sesión con Google
                </Button>
              </CardFooter>
            </Card>
            </form>
          </TabsContent>
          <TabsContent value="signup">
            <Card>
              <CardHeader>
                <CardTitle>Crear una Cuenta</CardTitle>
                <CardDescription>
                  Ingresa tus datos para empezar con SalonFlow.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                 <div className="space-y-2">
                  <Label htmlFor="name-signup">Nombre Completo</Label>
                  <Input 
                    id="name-signup" 
                    placeholder="John Doe" 
                    value={nameSignup}
                    onChange={(e) => setNameSignup(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="document-signup">Número de Documento</Label>
                  <Input 
                    id="document-signup" 
                    type="text" 
                    placeholder="12345678" 
                    value={documentSignup}
                    onChange={(e) => setDocumentSignup(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="phone-signup">Número de Celular</Label>
                  <Input 
                    id="phone-signup" 
                    type="tel" 
                    placeholder="3001234567" 
                    value={phoneSignup}
                    onChange={(e) => setPhoneSignup(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-signup">Contraseña</Label>
                  <Input 
                    id="password-signup" 
                    type="password"
                    value={passwordSignup}
                    onChange={(e) => setPasswordSignup(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                <Button onClick={handleRegistration} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Crear Cuenta
                </Button>
                 <p className="text-xs text-muted-foreground text-center">O</p>
                <Button variant="outline" className="w-full" disabled>
                  <LogIn className="mr-2 h-4 w-4" />
                  Registrarse con Google
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
        )}
      </div>
    </div>
  );
}

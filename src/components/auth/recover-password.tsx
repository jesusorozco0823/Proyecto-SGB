"use client";

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiClient } from '@/lib/api-client';

type MfaMethod = 'totp' | 'recovery';

export function RecoverPassword({
  onCancel,
  onDone,
  onCodes,
}: {
  onCancel: () => void;
  onDone: () => void;
  onCodes: (codes: string[]) => void;
}) {
  const [step, setStep] = useState<'identity' | 'password'>('identity');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [challenge, setChallenge] = useState('');
  const [needsMfa, setNeedsMfa] = useState(false);
  const [method, setMethod] = useState<MfaMethod>('totp');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const alternate = method === 'recovery';

  const ask = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await apiClient.post<{ challenge: string; mfa: boolean }>('/api/v1/auth/recover', { documentNumber, phone });
      setChallenge(result.challenge);
      setNeedsMfa(result.mfa);
      setStep('password');
      setLoading(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo iniciar la recuperación.');
      setLoading(false);
    }
  };

  const finish = async () => {
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await apiClient.post<{ recoveryCodes: string[] | null }>('/api/v1/auth/recover/complete', {
        challenge,
        password,
        ...(needsMfa ? { code, method } : {}),
      });
      if (result.recoveryCodes && result.recoveryCodes.length > 0) onCodes(result.recoveryCodes);
      else onDone();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo cambiar la contraseña.');
      setLoading(false);
    }
  };

  if (step === 'identity') {
    return (
      <Card>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void ask();
          }}
        >
          <CardHeader>
            <CardTitle>Recuperar contraseña</CardTitle>
            <CardDescription>Escribe el documento y el celular que quedaron en la cuenta.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="recover-document">Número de documento</Label>
              <Input id="recover-document" autoComplete="username" value={documentNumber} onChange={(event) => setDocumentNumber(event.target.value)} disabled={loading} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="recover-phone">Celular registrado</Label>
              <Input id="recover-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} disabled={loading} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button className="w-full" type="submit" disabled={loading || documentNumber.trim().length < 5 || phone.trim().length < 7}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Continuar
            </Button>
            <Button type="button" variant="ghost" className="w-full" disabled={loading} onClick={onCancel}>
              Volver al inicio de sesión
            </Button>
          </CardFooter>
        </form>
      </Card>
    );
  }

  return (
    <Card>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void finish();
        }}
      >
        <CardHeader>
          <CardTitle>{needsMfa && alternate ? 'Probar de otro modo' : 'Nueva contraseña'}</CardTitle>
          <CardDescription>
            {needsMfa && alternate
              ? 'Escribe un código de recuperación y elige la contraseña nueva. Ese código queda usado.'
              : needsMfa
                ? 'Confirma con el código de la aplicación y elige la contraseña nueva.'
                : 'Elige una contraseña de al menos 8 caracteres. Las sesiones abiertas se cierran.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {needsMfa && (
            <div className="space-y-2">
              <Label htmlFor="recover-code">{alternate ? 'Código de recuperación' : 'Código de 6 dígitos'}</Label>
              <Input
                id="recover-code"
                inputMode={alternate ? 'text' : 'numeric'}
                autoComplete="one-time-code"
                autoCapitalize="characters"
                maxLength={alternate ? 11 : 6}
                value={code}
                onChange={(event) => {
                  const next = alternate
                    ? event.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9-]/g, '').slice(0, 11)
                    : event.target.value.replace(/\D/g, '').slice(0, 6);
                  setCode(next);
                }}
                placeholder={alternate ? 'XXXXX-XXXXX' : '000000'}
                disabled={loading}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="recover-password">Nueva contraseña</Label>
            <Input id="recover-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={loading} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="recover-confirm">Confirmar contraseña</Label>
            <Input id="recover-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} disabled={loading} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button
            className="w-full"
            type="submit"
            disabled={loading || password.length < 8 || (needsMfa && (alternate ? code.replace(/-/g, '').length < 10 : code.length < 6))}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Guardar contraseña
          </Button>
          {needsMfa && (
            <Button
              type="button"
              variant="link"
              disabled={loading}
              onClick={() => {
                setMethod(alternate ? 'totp' : 'recovery');
                setCode('');
                setError('');
              }}
            >
              {alternate ? 'Usar la aplicación de autenticación' : 'Probar de otro modo'}
            </Button>
          )}
          <Button type="button" variant="ghost" className="w-full" disabled={loading} onClick={onCancel}>
            Volver al inicio de sesión
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

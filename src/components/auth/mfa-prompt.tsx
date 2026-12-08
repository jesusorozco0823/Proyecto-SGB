"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TotpSetup } from '@/components/auth/totp-setup';
import { apiClient } from '@/lib/api-client';
import { Loader2 } from 'lucide-react';

type MfaMethod = 'totp' | 'recovery';

export function MfaPrompt({
  challenge,
  setup,
  otpauthUrl,
  onSuccess,
  onCancel,
}: {
  challenge: string;
  setup: boolean;
  otpauthUrl: string | null;
  onSuccess: (recoveryCodes: string[] | null) => void;
  onCancel: () => void;
}) {
  const [method, setMethod] = useState<MfaMethod>('totp');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const alternate = method === 'recovery';

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await apiClient.post<{ recoveryCodes: string[] | null }>('/api/v1/auth/mfa', { challenge, code, method });
      onSuccess(result.recoveryCodes);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'El código no es válido.');
      setLoading(false);
    }
  };

  return (
    <Card>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <CardHeader>
          <CardTitle>{setup ? 'Activa el segundo factor' : alternate ? 'Probar de otro modo' : 'Código de verificación'}</CardTitle>
          <CardDescription>
            {setup
              ? 'Escanea el código QR y escribe el código de 6 dígitos que muestra la app.'
              : alternate
                ? 'Escribe uno de los códigos de recuperación que guardaste al activar el segundo factor. Cada código sirve una sola vez.'
                : 'Escribe el código de 6 dígitos de tu aplicación de autenticación.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {setup && otpauthUrl && <TotpSetup otpauthUrl={otpauthUrl} />}
          <div className="space-y-2">
            <Label htmlFor="mfa-code">{alternate ? 'Código de recuperación' : 'Código de 6 dígitos'}</Label>
            <Input
              id="mfa-code"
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
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button className="w-full" type="submit" disabled={loading || (alternate ? code.replace(/-/g, '').length < 10 : code.length < 6)}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirmar código
          </Button>
          {!setup && (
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

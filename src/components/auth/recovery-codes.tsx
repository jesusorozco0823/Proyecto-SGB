"use client";

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export function RecoveryCodes({
  codes,
  description,
  action,
  onContinue,
}: {
  codes: string[];
  description: string;
  action: string;
  onContinue: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copyCodes = async () => {
    await navigator.clipboard.writeText(codes.join('\n'));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Guarda estos códigos</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="grid grid-cols-2 gap-2">
          {codes.map((code) => (
            <li key={code} className="rounded-md bg-secondary px-3 py-2 text-center font-mono text-sm tracking-widest">
              {code}
            </li>
          ))}
        </ul>
        <Button type="button" variant="outline" className="w-full" onClick={copyCodes}>
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Códigos copiados' : 'Copiar códigos'}
        </Button>
      </CardContent>
      <CardFooter>
        <Button type="button" className="w-full" onClick={onContinue}>{action}</Button>
      </CardFooter>
    </Card>
  );
}

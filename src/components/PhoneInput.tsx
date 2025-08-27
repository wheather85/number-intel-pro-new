import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, Search } from "@/components/Icons";
import { formatPhoneNumber, isValidUSPhone } from '@/lib/phoneValidation';

interface PhoneInputProps {
  onAnalyze: (phoneNumber: string) => void;
  isLoading: boolean;
}

export function PhoneInput({ onAnalyze, isLoading }: PhoneInputProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const handleInputChange = (value: string) => {
    setInput(value);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValidUSPhone(input)) {
      setError('Please enter a valid US phone number');
      return;
    }
    
    onAnalyze(input);
  };

  const formattedValue = input ? formatPhoneNumber(input) : input;

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">
      <div className="space-y-2">
        <Label htmlFor="phone" className="text-sm font-medium">
          Phone Number
        </Label>
        <div className="relative">
          <Input
            id="phone"
            type="tel"
            placeholder="(612) 555-1234"
            value={formattedValue}
            onChange={(e) => handleInputChange(e.target.value)}
            className={`pr-12 ${error ? 'border-destructive' : ''}`}
            disabled={isLoading}
          />
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}
        <p className="text-xs text-muted-foreground">
          Enter a US phone number in any format: (612) 555-1234 or +16125551234
        </p>
      </div>
      
      <Button 
        type="submit"
        className="w-full"
        disabled={isLoading || !input.trim()}
        size="lg"
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Analyzing...
          </>
        ) : (
          <>
            <Search className="mr-2 h-4 w-4" />
            Analyze Number
          </>
        )}
      </Button>
    </form>
  );
}
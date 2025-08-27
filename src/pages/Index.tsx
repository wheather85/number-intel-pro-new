import { useState } from 'react';
import { PhoneInput } from '@/components/PhoneInput';
import { ResultsDisplay } from '@/components/ResultsDisplay';
import { BulkAnalysis } from '@/components/BulkAnalysis';
import { PhoneAnalysis } from '@/types/lookup';
import { toE164 } from '@/lib/phoneValidation';
import { Phone, Target, Zap, Upload } from "@/components/Icons";
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

const Index = () => {
  const [analysis, setAnalysis] = useState<PhoneAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showBulkAnalysis, setShowBulkAnalysis] = useState(false);

  const handleAnalyze = async (phoneNumber: string) => {
    setIsLoading(true);
    try {
      // Convert to E164 format for API call
      const e164Number = toE164(phoneNumber);
      if (!e164Number) {
        throw new Error('Invalid phone number format');
      }

      console.log(`Analyzing phone number: ${e164Number}`);

      // Call our Supabase edge function
      const { data, error } = await supabase.functions.invoke('phone-lookup', {
        body: { phoneNumber: e164Number }
      });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(error.message || 'Lookup failed');
      }

      if (!data.result) {
        throw new Error('No lookup data returned');
      }

      // Assessment is now provided by the edge function
      setAnalysis({
        lookup: data.result,
        assessment: data.assessment,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Analysis failed:', error);
      // You might want to show a toast notification here
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-10 h-10 bg-primary rounded-lg">
              <Phone className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Number Intel</h1>
              <p className="text-sm text-muted-foreground">
                Phone lead scoring from a single number
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {!analysis ? (
          /* Initial State - Input Form */
          <div className="max-w-2xl mx-auto text-center space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-2 text-primary">
                <Target className="h-8 w-8" />
                <Zap className="h-6 w-6" />
              </div>
              <h2 className="text-3xl font-bold text-foreground">
                Analyze Any US Phone Number
              </h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Get instant telecom intelligence and sales lead scoring to identify 
                SIP trunking, phone system refresh, and POTS replacement opportunities.
              </p>
            </div>

            <div className="bg-card p-8 rounded-lg border shadow-sm space-y-6">
              <PhoneInput onAnalyze={handleAnalyze} isLoading={isLoading} />
              
              <div className="flex items-center justify-center">
                <div className="flex items-center space-x-4 text-muted-foreground">
                  <span className="text-sm">or</span>
                </div>
              </div>
              
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setShowBulkAnalysis(true)}
              >
                <Upload className="h-4 w-4 mr-2" />
                Bulk Analysis (Upload CSV)
              </Button>
            </div>

            {/* Feature Highlights */}
            <div className="grid md:grid-cols-3 gap-6 text-center">
              <div className="space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <Phone className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Carrier Intelligence</h3>
                <p className="text-sm text-muted-foreground">
                  Current carrier, line type, LRN, and porting status
                </p>
              </div>
              <div className="space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <Target className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Lead Scoring</h3>
                <p className="text-sm text-muted-foreground">
                  HOT, WARM, or LOW priority with detailed reasoning
                </p>
              </div>
              <div className="space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Sales Opportunities</h3>
                <p className="text-sm text-muted-foreground">
                  SIP trunking, system refresh, and POTS replacement flags
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Results State */
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  Analysis Results
                </h2>
                <p className="text-muted-foreground">
                  {analysis.lookup.inputE164} • {new Date(analysis.timestamp).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setAnalysis(null)}
                className="text-primary hover:text-primary/80 font-medium"
              >
                ← Analyze Another Number
              </button>
            </div>
            
            <ResultsDisplay analysis={analysis} />
          </div>
        )}
      </main>
      
      {showBulkAnalysis && (
        <BulkAnalysis onClose={() => setShowBulkAnalysis(false)} />
      )}
    </div>
  );
};

export default Index;

import { useState, useRef } from 'react';
import { Upload, Download, FileText, Loader2, CheckCircle, AlertCircle, X } from "@/components/Icons";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { PhoneAnalysis, LookupResult, SalesAssessment } from '@/types/lookup';
import { supabase } from '@/integrations/supabase/client';
import { toE164, isValidUSPhone } from '@/lib/phoneValidation';
import Papa from 'papaparse';

interface BulkAnalysisProps {
  onClose: () => void;
}

interface BulkResult {
  phoneNumber: string;
  status: 'pending' | 'success' | 'error';
  analysis?: PhoneAnalysis;
  error?: string;
}

export function BulkAnalysis({ onClose }: BulkAnalysisProps) {
  const [results, setResults] = useState<BulkResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      complete: (results) => {
        const phoneNumbers: string[] = [];
        
        // Extract phone numbers from CSV (look for numbers in any column)
        results.data.forEach((row: any) => {
          if (Array.isArray(row)) {
            row.forEach((cell) => {
              const cellStr = String(cell).trim();
              if (cellStr && isValidUSPhone(cellStr)) {
                phoneNumbers.push(cellStr);
              }
            });
          } else if (typeof row === 'object') {
            Object.values(row).forEach((cell) => {
              const cellStr = String(cell).trim();
              if (cellStr && isValidUSPhone(cellStr)) {
                phoneNumbers.push(cellStr);
              }
            });
          }
        });

        // Remove duplicates
        const uniqueNumbers = [...new Set(phoneNumbers)];
        
        if (uniqueNumbers.length === 0) {
          alert('No valid US phone numbers found in the CSV file.');
          return;
        }

        // Initialize results
        const initialResults: BulkResult[] = uniqueNumbers.map(num => ({
          phoneNumber: num,
          status: 'pending'
        }));
        
        setResults(initialResults);
        startBulkProcessing(initialResults);
      },
      header: true,
      skipEmptyLines: true,
      error: (error) => {
        console.error('CSV parsing error:', error);
        alert('Error parsing CSV file. Please check the file format.');
      }
    });
  };

  const startBulkProcessing = async (initialResults: BulkResult[]) => {
    setIsProcessing(true);
    setProgress(0);

    for (let i = 0; i < initialResults.length; i++) {
      const result = initialResults[i];
      
      try {
        const e164Number = toE164(result.phoneNumber);
        if (!e164Number) {
          throw new Error('Invalid phone number format');
        }

        const { data, error } = await supabase.functions.invoke('phone-lookup', {
          body: { phoneNumber: e164Number }
        });

        if (error) {
          throw new Error(error.message || 'Lookup failed');
        }

        const analysis: PhoneAnalysis = {
          lookup: data.result,
          assessment: data.assessment,
          timestamp: new Date().toISOString(),
        };

        setResults(prev => prev.map((r, idx) => 
          idx === i ? { ...r, status: 'success', analysis } : r
        ));
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setResults(prev => prev.map((r, idx) => 
          idx === i ? { ...r, status: 'error', error: errorMessage } : r
        ));
      }

      setProgress(((i + 1) / initialResults.length) * 100);
      
      // Small delay to prevent rate limiting
      if (i < initialResults.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    setIsProcessing(false);
  };

  const downloadCSV = () => {
    const csvData = results.map(result => {
      if (result.status === 'success' && result.analysis) {
        const lookup = result.analysis.lookup;
        const assessment = result.analysis.assessment;
        
        return {
          'Phone Number': lookup.inputE164,
          'Current Carrier': lookup.currentCarrier || '',
          'Line Type': lookup.lineType || '',
          'Location': lookup.cityState || '',
          'Port Date': lookup.portedDate || '',
          'Ported': lookup.ported ? 'Yes' : 'No',
          'Priority': assessment.priority,
          'SIP Trunking Opportunity': assessment.opportunities.sipTrunking ? 'Yes' : 'No',
          'Phone System Refresh Opportunity': assessment.opportunities.phoneSystemRefresh ? 'Yes' : 'No',
          'AirDial POTS Replacement Opportunity': assessment.opportunities.airDialPOTSReplacement ? 'Yes' : 'No',
          'Reasons': assessment.reasons.join('; '),
          'Status': 'Success'
        };
      } else {
        return {
          'Phone Number': result.phoneNumber,
          'Current Carrier': '',
          'Line Type': '',
          'Location': '',
          'Port Date': '',
          'Ported': '',
          'Priority': '',
          'SIP Trunking Opportunity': '',
          'Phone System Refresh Opportunity': '',
          'AirDial POTS Replacement Opportunity': '',
          'Reasons': result.error || 'Processing failed',
          'Status': 'Error'
        };
      }
    });

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `phone-analysis-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const successCount = results.filter(r => r.status === 'success').length;
  const errorCount = results.filter(r => r.status === 'error').length;
  const pendingCount = results.filter(r => r.status === 'pending').length;

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-xl">Bulk Phone Number Analysis</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Upload a CSV file with phone numbers to analyze multiple numbers at once
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="flex-1 overflow-hidden">
          {results.length === 0 ? (
            <div className="text-center space-y-6">
              <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8">
                <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Upload CSV File</h3>
                <p className="text-muted-foreground mb-4">
                  Select a CSV file containing phone numbers. Numbers can be in any column.
                </p>
                <Button onClick={() => fileInputRef.current?.click()}>
                  <FileText className="h-4 w-4 mr-2" />
                  Choose File
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Progress Summary */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">
                      Processing {results.length} phone numbers
                    </p>
                    {isProcessing && (
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="text-sm text-muted-foreground">
                          Analyzing numbers...
                        </span>
                      </div>
                    )}
                  </div>
                  {!isProcessing && (
                    <Button onClick={downloadCSV} disabled={successCount === 0}>
                      <Download className="h-4 w-4 mr-2" />
                      Download Results
                    </Button>
                  )}
                </div>

                <Progress value={progress} className="h-2" />

                <div className="flex space-x-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Success: {successCount}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <span className="text-sm">Errors: {errorCount}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-4 w-4 text-blue-600" />
                    <span className="text-sm">Pending: {pendingCount}</span>
                  </div>
                </div>
              </div>

              {/* Results Table */}
              <div className="border rounded-lg overflow-hidden">
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left p-3 font-medium">Phone Number</th>
                        <th className="text-left p-3 font-medium">Status</th>
                        <th className="text-left p-3 font-medium">Priority</th>
                        <th className="text-left p-3 font-medium">Carrier</th>
                        <th className="text-left p-3 font-medium">Opportunities</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((result, index) => (
                        <tr key={index} className="border-t">
                          <td className="p-3 font-mono">{result.phoneNumber}</td>
                          <td className="p-3">
                            {result.status === 'pending' && (
                              <Badge variant="secondary">
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                Processing
                              </Badge>
                            )}
                            {result.status === 'success' && (
                              <Badge variant="secondary" className="bg-green-100 text-green-800">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Success
                              </Badge>
                            )}
                            {result.status === 'error' && (
                              <Badge variant="destructive">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Error
                              </Badge>
                            )}
                          </td>
                          <td className="p-3">
                            {result.analysis && (
                              <Badge 
                                variant={
                                  result.analysis.assessment.priority === 'HOT' ? 'destructive' :
                                  result.analysis.assessment.priority === 'WARM' ? 'default' : 'secondary'
                                }
                              >
                                {result.analysis.assessment.priority}
                              </Badge>
                            )}
                          </td>
                          <td className="p-3">
                            {result.analysis?.lookup.currentCarrier || (result.error ? '-' : '')}
                          </td>
                          <td className="p-3">
                            {result.analysis && (
                              <div className="flex flex-wrap gap-1">
                                {result.analysis.assessment.opportunities.sipTrunking && (
                                  <Badge variant="outline" className="text-xs">SIP</Badge>
                                )}
                                {result.analysis.assessment.opportunities.phoneSystemRefresh && (
                                  <Badge variant="outline" className="text-xs">Refresh</Badge>
                                )}
                                {result.analysis.assessment.opportunities.airDialPOTSReplacement && (
                                  <Badge variant="outline" className="text-xs">AirDial</Badge>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
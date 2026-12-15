import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, ScanSearch, ShieldCheck, AlertCircle, Leaf, RotateCcw, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';

interface DiagnosisResult {
  cropName: string;
  diseaseName: string;
  scientificName: string;
  confidence: number;
  severity: 'Low' | 'Moderate' | 'High';
  symptoms: string;
  organicRemedy: string;
  prevention: string;
}

export default function DiseaseScanner() {
  const { i18n } = useTranslation();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [symptomType, setSymptomType] = useState<string>('unknown');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [analysisSource, setAnalysisSource] = useState<'gemini' | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
      setResult(null);
      setScanError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    if (!imagePreview) return;
    setScanning(true);
    setScanError(null);
    try {
      const { data, error } = await supabase.functions.invoke('crop-disease-vision', {
        body: {
          imageBase64: imagePreview,
          symptomHint: symptomType === 'unknown' ? undefined : symptomType,
          language: i18n.language === 'en' ? 'en' : 'bn',
        },
      });
      if (!error && data?.isCropImage === false) {
        setResult(null);
        setAnalysisSource(null);
        setScanError(i18n.language === 'en'
          ? 'This does not look like a crop plant photo. Please upload a clear photo of a crop or its leaf.'
          : 'ছবিতে ফসলের গাছ বা পাতা বোঝা যাচ্ছে না। ফসলের গাছ/পাতার পরিষ্কার ছবি দিন।');
        return;
      }
      if (!error && data?.isCropImage === true && data?.diagnosis) {
        setResult(data.diagnosis as DiagnosisResult);
        setAnalysisSource('gemini');
        return;
      }
    } catch {
      // Show a service error rather than invent a diagnosis without image analysis.
    } finally {
      setScanning(false);
    }
    setResult(null);
    setAnalysisSource(null);
    setScanError(i18n.language === 'en'
      ? 'Image analysis is temporarily unavailable. Please try again shortly.'
      : 'ছবি বিশ্লেষণ সেবা সাময়িকভাবে পাওয়া যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।');
  };

  const handleReset = () => {
    setImagePreview(null);
    setResult(null);
    setAnalysisSource(null);
    setScanError(null);
  };

  return (
    <div className="container mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <ScanSearch className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">ফসলের রোগ ও পোকা শনাক্তকরণ (Disease Scanner)</h1>
          <p className="text-sm text-muted-foreground">
            ফসল বা পাতার ছবি দিন—ফসলের বা রোগের নাম আগে থেকে জানা লাগবে না। ছবি থেকে প্রাথমিক শনাক্তকরণ ও পরামর্শ পাবেন।
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">১. পাতার ছবি আপলোড করুন</CardTitle>
              <CardDescription>পরিষ্কার আলোতে ফসলের গাছ/পাতার ছবি দিন; মানুষ, পাখি বা অন্য ছবি হলে শনাক্ত করা হবে না।</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer hover:bg-muted/40 transition-colors min-h-[220px]">
              {imagePreview ? (
                <img src={imagePreview} alt="আপলোড করা ফসলের ছবি" className="max-h-48 rounded-lg object-contain" />
              ) : (
                <div className="flex flex-col items-center text-center gap-2 text-muted-foreground">
                  <Upload className="h-8 w-8 text-primary/70" />
                  <span className="text-sm font-medium text-foreground">ছবি আপলোড করতে ক্লিক করুন</span>
                  <span className="text-xs">PNG, JPG বা WEBP</span>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">ছবিতে যে লক্ষণ দেখছেন (না জানলে বাদ দিন)</label>
              <Select value={symptomType} onValueChange={setSymptomType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unknown">লক্ষণ বাছাই করিনি</SelectItem>
                  <SelectItem value="spots">পাতায় দাগ / পচন</SelectItem>
                  <SelectItem value="yellowing">পাতা হলুদ হয়ে যাওয়া</SelectItem>
                  <SelectItem value="insects">পোকামাকড় / পাতা মোড়ানো</SelectItem>
                  <SelectItem value="healthy">পাতা স্বাভাবিক দেখাচ্ছে</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" onClick={handleScan} disabled={!imagePreview || scanning}>
                {scanning ? 'ছবি বিশ্লেষণ করা হচ্ছে...' : 'ছবি বিশ্লেষণ করুন'}
              </Button>
              {imagePreview && (
                <Button variant="outline" size="icon" onClick={handleReset} title="রিসেট">
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">২. শনাক্তকরণ ফলাফল ও প্রতিকার</CardTitle>
            <CardDescription>প্রাথমিক বিশ্লেষণ ও জৈব ব্যবস্থাপনা</CardDescription>
          </CardHeader>
          <CardContent>
            {!result ? (
              <div className="flex flex-col items-center justify-center text-center py-12 text-muted-foreground gap-2">
                <Leaf className="h-10 w-10 text-muted-foreground/40" />
                <p className="text-sm">ফসল বা পাতার ছবি দিন। ফসলের নাম জানা না থাকলেও সমস্যা নেই।</p>
                {scanError && <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-left text-sm text-amber-800 dark:text-amber-200"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{scanError}</p>}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">{result.diseaseName}</h3>
                      {analysisSource === 'gemini' && (
                        <Badge variant="default" className="text-[10px] gap-1">
                          <Sparkles className="h-3 w-3" /> Gemini Vision
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">ফসল: {result.cropName || 'নিশ্চিত নয়'}</p>
                    {result.scientificName && <p className="text-xs italic text-muted-foreground">বৈজ্ঞানিক নাম: {result.scientificName}</p>}
                  </div>
                  <Badge variant={result.severity === 'High' ? 'destructive' : result.severity === 'Moderate' ? 'secondary' : 'outline'}>
                    প্রাথমিক মিল {result.confidence}%
                  </Badge>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <div className="font-medium flex items-center gap-1.5 mb-1">
                      <AlertCircle className="h-4 w-4 text-amber-500" /> লক্ষণ
                    </div>
                    <p className="text-xs text-muted-foreground">{result.symptoms}</p>
                  </div>

                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3">
                    <div className="font-medium flex items-center gap-1.5 mb-1 text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="h-4 w-4" /> জৈব ও পরিবেশবান্ধব প্রতিকার
                    </div>
                    <p className="text-xs text-muted-foreground">{result.organicRemedy}</p>
                  </div>

                  <div className="rounded-lg border p-3">
                    <div className="font-medium mb-1">প্রতিরোধমূলক ব্যবস্থা</div>
                    <p className="text-xs text-muted-foreground">{result.prevention}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">এটি ছবিভিত্তিক প্রাথমিক মূল্যায়ন। নিশ্চিত হওয়ার আগে স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন।</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

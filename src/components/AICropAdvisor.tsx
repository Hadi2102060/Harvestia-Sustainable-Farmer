import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { LocalWeatherDay } from '@/hooks/useLocalWeather';
import { useTranslation } from 'react-i18next';

interface AdviceItem {
  id: string;
  category: 'irrigation' | 'fertilizer' | 'weather' | 'pest';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
}

export interface Observation {
  date: string;
  value: number;
}

interface AICropAdvisorProps {
  weather: LocalWeatherDay | null
  soilMoisture: Observation | null
  soilMoistureSource: 'smap' | 'power' | null
  precipitation: Observation | null
  loading: boolean
  onRefresh: () => void
}

export const AICropAdvisor: React.FC<AICropAdvisorProps> = ({
  weather,
  soilMoisture,
  soilMoistureSource,
  precipitation,
  loading,
  onRefresh,
}) => {
  const { t } = useTranslation();

  const adviceList = useMemo<AdviceItem[]>(() => {
    const items: AdviceItem[] = [];
    const temp = weather?.T2M;
    const humidity = weather?.RH2M;
    const rain = precipitation?.value;
    const moisture = soilMoisture?.value;

    if (typeof moisture === 'number') {
      if (moisture < 30) {
        items.push({
          id: 'irr-low',
          category: 'irrigation',
          priority: 'medium',
          title: 'Root-zone moisture is below the generic threshold',
          description: `${soilMoistureSource === 'power' ? 'NASA POWER GWETROOT modelled' : 'NASA SMAP L4 estimated'} root-zone wetness was ${moisture.toFixed(1)}%. The 30% threshold is only a generic alert; verify crop stage, soil field capacity, and field conditions before irrigating.`,
        });
      } else {
        items.push({
          id: 'irr-ok',
          category: 'irrigation',
          priority: 'low',
          title: 'Root-zone moisture is above the generic threshold',
          description: `${soilMoistureSource === 'power' ? 'NASA POWER GWETROOT modelled' : 'NASA SMAP L4 estimated'} root-zone wetness was ${moisture.toFixed(1)}%. This estimate is not a substitute for checking the field or crop-specific water needs.`,
        });
      }
    }

    if (typeof rain === 'number' && rain > 5) {
      items.push({
        id: 'irr-rain',
        category: 'irrigation',
        priority: 'medium',
        title: 'Recent rainfall was measured',
        description: `NASA GPM measured ${rain.toFixed(1)} mm for ${precipitation?.date}. This is observed rainfall, not a forecast; check for standing water before irrigating.`,
      });
    }

    if (typeof temp === 'number' && temp >= 34) {
      items.push({
        id: 'temp-high',
        category: 'weather',
        priority: 'high',
        title: 'High recent daily temperature',
        description: `NASA POWER daily temperature was ${temp.toFixed(1)}°C on ${weather?.date}. Avoid treating this historical daily value as a forecast.`,
      });
    } else if (typeof temp === 'number' && temp <= 15) {
      items.push({
        id: 'temp-low',
        category: 'weather',
        priority: 'medium',
        title: 'Low recent daily temperature',
        description: `NASA POWER daily temperature was ${temp.toFixed(1)}°C on ${weather?.date}. Check local conditions and crop-stage guidance.`,
      });
    }

    if (typeof humidity === 'number' && humidity >= 80) {
      items.push({
        id: 'pest-hum',
        category: 'pest',
        priority: 'medium',
        title: 'High recent relative humidity',
        description: `NASA POWER measured ${humidity}% relative humidity on ${weather?.date}. Inspect crops for disease symptoms; this reading alone does not confirm disease risk.`,
      });
    }

    if (typeof rain === 'number') {
      items.push({
        id: 'fert-tip',
        category: 'fertilizer',
        priority: 'low',
        title: 'Use measured rainfall when planning fertilizer',
        description: rain > 5
          ? `GPM measured ${rain.toFixed(1)} mm on ${precipitation?.date}; avoid applying fertilizer immediately before expected heavy rain, and consult a local forecast.`
          : `GPM measured ${rain.toFixed(1)} mm on ${precipitation?.date}. Check a local forecast and soil conditions before applying fertilizer.`,
      });
    }

    return items;
  }, [weather, precipitation, soilMoisture, soilMoistureSource]);

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-background to-background">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">{t('advisor.title')}</CardTitle>
              <CardDescription>{t('advisor.subtitle')}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={onRefresh} disabled={loading} title="রিফ্রেশ করুন">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          {adviceList.length ? adviceList.map((item) => (
            <div key={item.id} className="rounded-lg border bg-card p-3.5 shadow-sm flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-medium text-sm">
                  {item.priority === 'high' ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  )}
                  <span>{item.title}</span>
                </div>
                <Badge variant={item.priority === 'high' ? 'destructive' : item.priority === 'medium' ? 'secondary' : 'outline'} className="text-[10px]">
                  {item.priority === 'high' ? 'জরুরি' : item.priority === 'medium' ? 'সতর্কতা' : 'পরামর্শ'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
            </div>
          )) : (
            <p className="text-sm text-muted-foreground md:col-span-2">
              {loading ? 'Loading NASA observations…' : 'Advice unavailable until current-location NASA observations are available.'}
            </p>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Thresholds are general rules of thumb, not crop-specific prescriptions.
        </p>
      </CardContent>
    </Card>
  );
};

export default AICropAdvisor;

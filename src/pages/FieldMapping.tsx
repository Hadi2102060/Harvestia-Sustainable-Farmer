import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Map, Layers, Compass, Eye } from 'lucide-react';
import { AgricultureMap } from '@/components/AgricultureMap';
import { useLocalWeather } from '@/hooks/useLocalWeather';

export default function FieldMapping() {
  const { coords } = useLocalWeather();
  const [viewMode, setViewMode] = useState<'satellite' | 'ndvi' | '3d'>('satellite');

  const centerLat = coords?.lat ?? 23.8103;
  const centerLng = coords?.lon ?? 90.4125;

  return (
    <div className="container mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <Map className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">জমি ম্যাপিং ও স্যাটেলাইট বিশ্লেষণ (Field Mapping)</h1>
            <p className="text-sm text-muted-foreground">
              জমির সীমানা নির্ধারণ, পরিবর্তন শনাক্তকরণ এবং 3D স্যাটেলাইট ভিজ্যুয়ালাইজেশন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={viewMode === 'satellite' ? 'default' : 'outline'}
            onClick={() => setViewMode('satellite')}
          >
            <Eye className="h-4 w-4 mr-1.5" /> Boundary Map
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'ndvi' ? 'default' : 'outline'}
            onClick={() => setViewMode('ndvi')}
          >
            <Layers className="h-4 w-4 mr-1.5" /> Change Detection
          </Button>
          <Button
            size="sm"
            variant={viewMode === '3d' ? 'default' : 'outline'}
            onClick={() => setViewMode('3d')}
          >
            <Compass className="h-4 w-4 mr-1.5" /> 3D Visualization
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">বর্তমান কো-অর্ডিনেট</CardTitle>
          </CardHeader>
          <CardContent className="text-sm font-mono">
            {centerLat.toFixed(4)}°N, {centerLng.toFixed(4)}°E
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">সক্রিয় লেয়ার</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">
              {viewMode === 'satellite'
                ? 'Field Boundary Mapping'
                : viewMode === 'ndvi'
                ? 'Vegetation Change Detection'
                : '3D Terrain & Elevation'}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">স্যাটেলাইট রেজোলিউশন</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            NASA GIBS MODIS / SMAP / GPM + MapLibre
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">ইন্টারঅ্যাক্টিভ ফার্ম ম্যাপ</CardTitle>
          <CardDescription>জুম ও প্যান করে আপনার জমির অবস্থা দেখুন</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-[460px] w-full">
            <AgricultureMap />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

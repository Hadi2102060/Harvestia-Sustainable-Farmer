import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Beef, MapPin, Sprout, RotateCw, Plus } from 'lucide-react';

interface PastureZone {
  id: string;
  name: string;
  herdSize: number;
  ndviHealth: number;
  status: 'Active Grazing' | 'Resting' | 'Ready';
  location: string;
}

const STORAGE_KEY = 'harvestia_pastures_v1';

const INITIAL_PASTURES: PastureZone[] = [
  {
    id: 'p-1',
    name: 'উত্তর চারণভূমি (North Paddock)',
    herdSize: 18,
    ndviHealth: 84,
    status: 'Active Grazing',
    location: '23.810°N, 90.412°E',
  },
  {
    id: 'p-2',
    name: 'পূর্ব ঘাসের মাঠ (East Meadow)',
    herdSize: 0,
    ndviHealth: 91,
    status: 'Ready',
    location: '23.812°N, 90.415°E',
  },
  {
    id: 'p-3',
    name: 'দক্ষিণ ব্লক (South Pasture)',
    herdSize: 0,
    ndviHealth: 58,
    status: 'Resting',
    location: '23.808°N, 90.410°E',
  },
];

export default function LivestockGrazing() {
  const [pastures, setPastures] = useState<PastureZone[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as PastureZone[]) : INITIAL_PASTURES;
    } catch {
      return INITIAL_PASTURES;
    }
  });
  const [newName, setNewName] = useState('');
  const [newHerd, setNewHerd] = useState('10');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pastures));
    } catch {
      // ignore storage errors
    }
  }, [pastures]);

  const rotateStatus = (id: string) => {
    setPastures((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextStatus: PastureZone['status'] =
          p.status === 'Active Grazing' ? 'Resting' : p.status === 'Resting' ? 'Ready' : 'Active Grazing';
        return { ...p, status: nextStatus };
      })
    );
  };

  const addPasture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setPastures((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        name: newName.trim(),
        herdSize: Number(newHerd) || 0,
        ndviHealth: 80,
        status: 'Ready',
        location: '23.811°N, 90.413°E',
      },
    ]);
    setNewName('');
  };

  return (
    <div className="container mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <Beef className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">গবাদিপশু চারণ ও পশু ব্যবস্থাপনা (Livestock Grazing)</h1>
          <p className="text-sm text-muted-foreground">
            ঘূর্ণায়মান চারণ পরিকল্পনা, ঘাসের স্বাস্থ্য (NDVI) এবং পশুর অবস্থান পর্যবেক্ষণ
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">নতুন চারণভূমি যোগ করুন</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={addPasture} className="flex flex-wrap gap-2">
            <Input
              placeholder="চারণভূমির নাম (যেমন: পশ্চিম মাঠ)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1 min-w-[200px]"
            />
            <Input
              type="number"
              min={0}
              placeholder="পশুর সংখ্যা"
              value={newHerd}
              onChange={(e) => setNewHerd(e.target.value)}
              className="w-32"
            />
            <Button type="submit" disabled={!newName.trim()}>
              <Plus className="h-4 w-4 mr-1" /> যোগ করুন
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {pastures.map((p) => (
          <Card key={p.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{p.name}</CardTitle>
                <Badge
                  variant={
                    p.status === 'Active Grazing'
                      ? 'default'
                      : p.status === 'Ready'
                      ? 'secondary'
                      : 'outline'
                  }
                >
                  {p.status}
                </Badge>
              </div>
              <CardDescription className="text-xs flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {p.location}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Sprout className="h-4 w-4 text-emerald-500" /> ঘাসের স্বাস্থ্য (NDVI)
                </span>
                <span className="font-semibold">{p.ndviHealth}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">পশুর সংখ্যা</span>
                <span className="font-semibold">{p.herdSize} টি</span>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={() => rotateStatus(p.id)}>
                <RotateCw className="h-3.5 w-3.5 mr-1.5" /> রোটেশন স্ট্যাটাস পরিবর্তন
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
